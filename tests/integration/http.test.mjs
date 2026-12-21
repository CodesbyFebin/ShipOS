import test, { before, after } from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { spawn, execFileSync } from "node:child_process";
import { createServer } from "node:net";
import { PrismaClient } from "@prisma/client";
import { sha256 } from "../../src/lib/shipos/security.mjs";
import { storedApiKeyFields } from "../../src/lib/shipos/api-keys.mjs";

const password = "integration-only-random-password-0123456789";
const user = (username,tenant,role)=>({username,tenant,role,tokenHash:sha256(password)});
const accounts=[user("alice","alpha","OWNER"),user("bob","beta","OWNER"),user("reader","alpha","VIEWER"),user("member","alpha","MEMBER")];
const key="skos_"+"a".repeat(32);
let directory, prisma, server, origin, projectId, auditId, teamId, scheduledId;
let logs="";
async function port() {
  const s=createServer(); await new Promise(r=>s.listen(0,"127.0.0.1",r));
  const value=s.address().port; await new Promise(r=>s.close(r)); return value;
}
async function start(local=false) {
  const p=await port();
  origin="http://127.0.0.1:"+p;
  const env={...process.env, NODE_ENV:"production", DATABASE_URL:"file:"+join(directory,"test.db"), PORT:String(p), HOSTNAME:"127.0.0.1",
    SHIPOS_LOCAL_DEMO:local?"1":"", SHIPOS_WORKSPACES:local?"":JSON.stringify(accounts), SHIPOS_PUBLIC_ORIGIN:origin,
    STRIPE_SECRET_KEY:"", STRIPE_WEBHOOK_SECRET:"", STRIPE_PRICE_MONTHLY:"", STRIPE_PRICE_LIFETIME:"", STRIPE_PRICE_TEAM:""};
  logs="";
  server=spawn(process.execPath,[resolve(".next/standalone/server.js")],{env,stdio:["ignore","pipe","pipe"]});
  for(const stream of [server.stdout,server.stderr]) stream.on("data",b=>logs+=b.toString());
  for(let i=0;i<150;i++){
    if (server.exitCode !== null) throw new Error("Server exited: "+logs);
    try { if((await fetch(origin+"/api/health")).ok) return; } catch {}
    await new Promise(r=>setTimeout(r,100));
  }
  throw new Error("Server health check did not pass: "+logs);
}
async function stop() {
  if (!server || server.exitCode!==null) return;
  const exit=new Promise(r=>server.once("exit",r)); server.kill("SIGTERM"); await exit;
}
async function call(path, {as="alice",method="GET",body,headers={}}={}) {
  const h={...headers};
  if(as) h.Authorization="Basic "+Buffer.from(as+":"+password).toString("base64");
  if(body!==undefined){h["Content-Type"]="application/json";body=JSON.stringify(body);}
  return fetch(origin+path,{method,headers:h,body});
}
before(async()=>{
  directory=await mkdtemp(join(tmpdir(),"shipos-integration-"));
  const databaseUrl="file:"+join(directory,"test.db");
  await writeFile(join(directory,"test.db"),"");
  execFileSync(resolve("node_modules/.bin/prisma"),["db","push","--skip-generate"],{env:{...process.env,DATABASE_URL:databaseUrl},stdio:"pipe"});
  prisma=new PrismaClient({datasourceUrl:databaseUrl});
  const repo={repoUrl:"https://github.com/example/repo",owner:"example",repo:"repo"};
  projectId=(await prisma.shipProject.create({data:{...repo,tenantId:"alpha",status:"ready"}})).id;
  auditId=(await prisma.auditJob.create({data:{...repo,tenantId:"alpha",status:"ready",source:"file-list"}})).id;
  teamId=(await prisma.teamMember.create({data:{tenantId:"alpha",name:"Private member",handle:"private@example.org"}})).id;
  scheduledId=(await prisma.scheduledAudit.create({data:{...repo,tenantId:"alpha"}})).id;
  await prisma.shipProject.create({data:{...repo,tenantId:"main",status:"ready"}});
  await prisma.proState.create({data:{id:"alpha",tier:"PRO",plan:"lifetime",verifiedPayment:false}});
  await prisma.apiKey.create({data:{...storedApiKeyFields(key),label:"Legacy fixture",tenantId:"main"}});
  await start();
});
after(async()=>{await stop();await prisma?.$disconnect(); if(directory) await rm(directory,{recursive:true,force:true});});
test("health public; every protected route refuses anonymous reads and mutations",async()=>{
  assert.equal((await call("/api/health",{as:null})).status,200);
  for(const path of ["/api/projects","/api/audit","/api/upgrade","/api/optimize","/api/demo","/api/team","/api/apikeys","/api/pro","/api/scheduled","/api/feedback","/api/render","/api/v1/evidence","/api/projects/"+projectId,"/api/projects/"+projectId+"/export","/api/audit/"+auditId]){
    assert.equal((await call(path,{as:null})).status,401,path);
  }
  for(const path of ["/api/ship","/api/audit","/api/audit/offline","/api/team","/api/pro","/api/demo","/api/upgrade","/api/optimize","/api/story","/api/repo-kit","/api/feedback","/api/scheduled","/api/render","/api/v1/evidence"]){
    assert.equal((await call(path,{as:null,method:"POST",body:{}})).status,401,path);
  }
});
test("cross-workspace lists, ID reads, exports and writes cannot reveal or alter rows",async()=>{
  assert.equal((await (await call("/api/projects")).json()).length,1);
  assert.deepEqual(await (await call("/api/projects",{as:"bob"})).json(),[]);
  assert.deepEqual(await (await call("/api/team",{as:"bob"})).json(),[]);
  for(const path of ["/api/projects/"+projectId,"/api/projects/"+projectId+"/export","/api/audit/"+auditId]){
    assert.equal((await call(path,{as:"bob"})).status,404,path);
  }
  assert.equal((await call("/api/projects/"+projectId,{as:"bob",method:"DELETE"})).status,404);
  assert.equal((await call("/api/team?id="+teamId,{as:"bob",method:"DELETE"})).status,404);
  assert.equal((await call("/api/scheduled?id="+scheduledId,{as:"bob",method:"DELETE"})).status,404);
  assert.equal((await call("/api/story",{as:"bob",method:"POST",body:{jobId:auditId,kind:"video"}})).status,404);
  assert.ok(await prisma.shipProject.findUnique({where:{id:projectId}}));
});
test("role, cross-origin, invalid field and body limits are enforced before side effects",async()=>{
  assert.equal((await call("/api/projects",{as:"reader"})).status,200);
  assert.equal((await call("/api/audit/offline",{as:"reader",method:"POST",body:{files:"README.md"}})).status,403);
  assert.equal((await call("/api/team",{as:"member"})).status,403);
  assert.equal((await call("/api/team",{as:"member",method:"POST",body:{handle:"test"}})).status,403);
  assert.equal((await call("/api/audit/offline",{method:"POST",headers:{Origin:"https://attacker.example"},body:{files:"README.md"}})).status,403);
  assert.equal((await call("/api/audit",{method:"POST",body:{repoUrl:42}})).status,400);
  assert.equal((await call("/api/feedback",{method:"POST",body:{fixId:"A",helpful:"false"}})).status,400);
  assert.equal((await call("/api/audit/offline",{method:"POST",body:{files:"x".repeat(1024*1024+1)}})).status,413);
});
test("real offline audit persists only in the authenticated workspace; feedback isolated",async()=>{
  const response=await call("/api/audit/offline",{method:"POST",body:{name:"fixture",files:["README.md","package.json","src/index.js"],readme:"# Repo"}});
  assert.equal(response.status,200,await response.clone().text());
  const {job}=await response.json();
  assert.equal((await prisma.auditJob.findUnique({where:{id:job.id}})).tenantId,"alpha");
  assert.equal((await call("/api/audit/"+job.id,{as:"bob"})).status,404);
  assert.equal((await call("/api/feedback",{method:"POST",body:{fixId:"fixture",helpful:true}})).status,200);
  assert.equal((await (await call("/api/feedback",{as:"bob"})).json()).total,0);
});
test("hosted licence, API key and simulated render fail closed; webhook never grants without provider",async()=>{
  const licence=await (await call("/api/pro")).json();
  assert.equal(licence.tier,"FREE"); assert.equal(licence.active,false);
  for(const action of ["checkout","restore","cancel"]) assert.equal((await call("/api/pro",{method:"POST",body:{action,plan:"team"}})).status,503);
  assert.equal((await call("/api/apikeys",{method:"POST",body:{label:"test"}})).status,403);
  assert.equal((await call("/api/render")).status,503);
  assert.equal((await call("/api/v1/audit",{as:null,method:"POST",headers:{"x-api-key":key},body:{repoUrl:"example/repo"}})).status,401);
  assert.equal((await call("/api/billing/webhook",{as:null,method:"POST",body:{id:"evt_fake"}})).status,503);
  assert.equal((await prisma.proState.findUnique({where:{id:"alpha"}})).verifiedPayment,false);
});
test("interrupted max-attempt jobs are recovered as explicit errors, not orphaned forever",async()=>{
  const job=await prisma.upgradeJob.create({data:{tenantId:"alpha",owner:"example",repo:"repo",repoUrl:"https://github.com/example/repo",status:"processing",attempts:3,leaseId:"stale",leaseUntil:new Date(0)}});
  let actual;
  for(let i=0;i<40;i++){ actual=await prisma.upgradeJob.findUnique({where:{id:job.id}}); if(actual.status==="error") break; await new Promise(r=>setTimeout(r,250)); }
  assert.equal(actual.status,"error",logs);
  assert.equal(actual.leaseId,null);
});
test("durable per-workspace rate limits cannot be bypassed by changing authenticated username",async()=>{
  // Preseed current write window; no large request burst or external API calls.
  const period=60000, window=Math.floor(Date.now()/period);
  const id="workspace:alpha:write:"+period+":"+window;
  await prisma.rateBucket.upsert({where:{id},create:{id,count:30,expiresAt:new Date((window+1)*period)},update:{count:30}});
  assert.equal((await call("/api/feedback",{method:"POST",body:{fixId:"x",helpful:true}})).status,429);
  assert.equal((await call("/api/feedback",{as:"member",method:"POST",body:{fixId:"x",helpful:true}})).status,429);
  assert.equal((await call("/api/feedback",{as:"bob",method:"POST",body:{fixId:"x",helpful:true}})).status,200);
});
test("explicit local demo preserves legacy records and checkout, distinct from hosted paid state",async()=>{
  await stop(); await start(true);
  const list=await call("/api/projects",{as:null});
  assert.equal(list.status,200,await list.clone().text());
  assert.equal((await list.json()).length,1);
  const checkout=await call("/api/pro",{as:null,method:"POST",body:{action:"checkout",plan:"team"}});
  assert.equal(checkout.status,200,await checkout.clone().text());
  assert.equal((await checkout.json()).tier,"TEAM");
  assert.equal((await prisma.proState.findUnique({where:{id:"main"}})).verifiedPayment,false);
  const generated = await call("/api/apikeys",{as:null,method:"POST",body:{label:"local-test"}});
  assert.equal(generated.status,200,await generated.clone().text());
  const created=await generated.json();
  assert.ok(created.key.startsWith("skos_"));
  const records=await (await call("/api/apikeys",{as:null})).json();
  assert.ok(records.every(r=>r.key!==created.key));
  assert.equal((await prisma.apiKey.findUnique({where:{id:created.id}})).key,sha256(created.key));
  const invite=await call("/api/team",{as:null,method:"POST",body:{name:"Example",handle:"local-user"}});
  assert.equal(invite.status,200,await invite.clone().text());
  assert.equal((await prisma.teamMember.findUnique({where:{id:(await invite.json()).id}})).tenantId,"main");
});
