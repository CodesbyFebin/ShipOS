import test from "node:test";
import assert from "node:assert/strict";
import { createHmac } from "node:crypto";
import { DatabaseSync } from "node:sqlite";
import { authenticate, allowedOrigin, mayAccess, readLimited, sha256, validBody, workspaceAccounts } from "../src/lib/shipos/security.mjs";
import { evidenceTarget, publicIPv4 } from "../src/lib/shipos/evidence-fetch.mjs";
import { verifyStripeSignature, activeLicence } from "../src/lib/shipos/stripe-signature.mjs";
import { migrateV2 } from "../scripts/migrate-v2.mjs";

const password = "workspace-test-token-".repeat(3);
const row = { username:"alice", tenant:"alpha", tokenHash:sha256(password), role:"OWNER" };
const env = { SHIPOS_WORKSPACES:JSON.stringify([row]), SHIPOS_PUBLIC_ORIGIN:"https://shipos.example" };
const request = (headers = {}, url = "https://shipos.example/api/audit") => new Request(url, { headers });
const auth = "Basic " + Buffer.from("alice:"+password).toString("base64");

test("production auth fails closed, ignores spoofed workspace headers and old admin secrets", () => {
  assert.equal(authenticate(request(), {}), null);
  assert.equal(authenticate(request({"x-shipos-admin-token":password,"x-tenant-id":"alpha"}), env), null);
  assert.equal(authenticate(request({Authorization:auth}), env).tenant,"alpha");
  assert.equal(authenticate(request({Authorization:auth+"bad"}), env), null);
  assert.equal(authenticate(request({Authorization:auth,"x-tenant-id":"beta"}), env).tenant,"alpha");
});
test("invalid configuration fails closed and legacy tenant cannot be configured", () => {
  assert.deepEqual(workspaceAccounts({SHIPOS_WORKSPACES:JSON.stringify([{...row,tenant:"main"}])}),[]);
  assert.deepEqual(workspaceAccounts({SHIPOS_WORKSPACES:JSON.stringify([row,row])}),[]);
  assert.deepEqual(workspaceAccounts({SHIPOS_WORKSPACES:"nope"}),[]);
});
test("operator local demo requires explicit, loopback-only opt-in", () => {
  const local = request({host:"127.0.0.1:3000"},"http://127.0.0.1:3000/");
  assert.equal(authenticate(local,{}),null);
  assert.equal(authenticate(local,{SHIPOS_LOCAL_DEMO:"1"}).demo,true);
  assert.equal(authenticate(request({host:"remote.example"}),{SHIPOS_LOCAL_DEMO:"1"}),null);
  assert.equal(authenticate(local,{...env,SHIPOS_LOCAL_DEMO:"1"}),null);
});
test("role and origin policies deny cross-site writes", () => {
  assert.equal(mayAccess("VIEWER","POST"),false);
  assert.equal(mayAccess("VIEWER","GET"),true);
  assert.equal(mayAccess("MEMBER","GET",true),false);
  assert.equal(mayAccess("ADMIN","DELETE",true),true);
  assert.equal(allowedOrigin(request({origin:"https://evil.example"}),env),false);
  assert.equal(allowedOrigin(request({origin:"https://shipos.example"}),env),true);
  assert.equal(allowedOrigin(request({"sec-fetch-site":"cross-site"}),env),false);
  assert.equal(allowedOrigin(request({"sec-fetch-site":"same-site"}),env),false);
});
test("input validation rejects null, type confusion, and oversized streaming bodies", async () => {
  for (const body of [null, [], {repoUrl:7},{helpful:"false"},{enabled:null},{files:[1]},{targetSeconds:999},{artifacts:{x:5}}]) assert.equal(validBody(body),false);
  assert.equal(validBody({repoUrl:"https://github.com/example/project",helpful:false}),true);
  await assert.rejects(readLimited(new Request("https://example.org",{method:"POST",body:"0123456789"}),5),RangeError);
  assert.equal(await readLimited(new Request("https://example.org",{method:"POST",body:"{}"}),5),"{}");
});
test("evidence targets refuse internal IPs, insecure schemes and unapproved origins", () => {
  for (const url of ["http://github.com/a/b","https://127.0.0.1","https://169.254.169.254","https://github.com@evil.example","https://github.com:8080","https://localhost","https://foo.example"]) assert.throws(()=>evidenceTarget(url,{}));
  assert.equal(evidenceTarget("https://github.com/a/b",{}).hostname,"github.com");
  assert.equal(evidenceTarget("https://public.example",{SHIPOS_EVIDENCE_ORIGINS:"https://public.example"}).hostname,"public.example");
  for (const ip of ["127.0.0.1","10.0.0.1","169.254.169.254","172.16.0.1","192.168.1.1","100.64.0.1","::1","::ffff:127.0.0.1","224.0.0.1"]) assert.equal(publicIPv4(ip),false);
  assert.equal(publicIPv4("8.8.8.8"),true);
});
test("Stripe webhooks reject forged, stale, altered or malformed raw bodies", () => {
  const raw='{"id":"evt_test","type":"checkout.session.completed"}', secret="whsec_test_only", now=1700000000;
  const sig=(time,body)=>createHmac("sha256",secret).update(time+"."+body).digest("hex");
  const header="t="+now+",v1="+sig(now,raw);
  assert.equal(verifyStripeSignature(raw,header,secret,now),true);
  assert.equal(verifyStripeSignature(raw+" ",header,secret,now),false);
  assert.equal(verifyStripeSignature(raw,header,secret,now+301),false);
  assert.equal(verifyStripeSignature(raw,"t="+now+",v1=123",secret,now),false);
  assert.equal(verifyStripeSignature(raw,header,"whsec_wrong",now),false);
  assert.equal(verifyStripeSignature(raw,"t="+now+","+header,secret,now),false);
});
test("only verified nonexpired entitlements count in hosted mode", () => {
  const state={tier:"PRO",verifiedPayment:false,expiresAt:null};
  assert.equal(activeLicence(state),false);
  assert.equal(activeLicence(state,true),true);
  assert.equal(activeLicence({...state,verifiedPayment:true,expiresAt:new Date(1)},false,2),false);
  assert.equal(activeLicence({...state,verifiedPayment:true},false,2),true);
  assert.equal(activeLicence({...state,tier:"FREE"},true),false);
});
test("SQLite upgrade is additive, repeatable, and quarantines legacy records and demo payment", () => {
  const db = new DatabaseSync(":memory:");
  try {
    db.exec(`CREATE TABLE ShipProject(id TEXT PRIMARY KEY); INSERT INTO ShipProject VALUES ('project-1'); CREATE TABLE ProState(id TEXT PRIMARY KEY,tier TEXT); INSERT INTO ProState VALUES ('main','PRO');`);
    migrateV2(db); migrateV2(db);
    const project=db.prepare("SELECT * FROM ShipProject").get(), pro=db.prepare("SELECT * FROM ProState").get();
    assert.equal(project.id,"project-1"); assert.equal(project.tenantId,"main"); assert.equal(project.attempts,0);
    assert.equal(pro.tier,"PRO"); assert.equal(pro.verifiedPayment,0);
    assert.equal(db.prepare("SELECT COUNT(*) AS total FROM BillingEvent").get().total,0);
  } finally { db.close(); }
});
