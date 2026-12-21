import { lookup } from "node:dns/promises";
import { request } from "node:https";
import { BlockList, isIP } from "node:net";

const blocked = new BlockList();
for (const [network, prefix] of [
  ["0.0.0.0",8], ["10.0.0.0",8], ["100.64.0.0",10], ["127.0.0.0",8],
  ["169.254.0.0",16], ["172.16.0.0",12], ["192.0.0.0",24], ["192.0.2.0",24],
  ["192.168.0.0",16], ["198.18.0.0",15], ["198.51.100.0",24], ["203.0.113.0",24],
  ["224.0.0.0",4], ["240.0.0.0",4],
]) blocked.addSubnet(network, prefix, "ipv4");
export function publicIPv4(address) { return isIP(address) === 4 && !blocked.check(address, "ipv4"); }
export function evidenceTarget(value, env = process.env) {
  const url = new URL(String(value));
  const allowed = new Set(["https://github.com", ...String(env.SHIPOS_EVIDENCE_ORIGINS || "").split(",").map(s => s.trim()).filter(Boolean)]);
  if (url.protocol !== "https:" || url.username || url.password || url.port || isIP(url.hostname) ||
      !allowed.has(url.origin)) throw new Error("Evidence URL is not an approved HTTPS origin");
  return url;
}
export async function safeEvidenceFetch(value) {
  const url = evidenceTarget(value);
  const addresses = await lookup(url.hostname, { all: true, family: 4 });
  if (!addresses.length || addresses.some(a => !publicIPv4(a.address))) throw new Error("Evidence target resolves to a non-public address");
  const ip = addresses[0].address;
  return new Promise((resolve, reject) => {
    const req = request(url, { method: "GET", family: 4, lookup: (_host, options, cb) => {
      if (options.all) cb(null, [{ address: ip, family: 4 }]);
      else cb(null, ip, 4);
    }, headers: { "User-Agent": "ShipOS-Evidence/2.0", Accept: "text/html, application/json" } }, res => {
      if (res.statusCode >= 300 && res.statusCode < 400) { res.destroy(); reject(new Error("Redirects are not permitted")); return; }
      let bytes = 0; const chunks = [];
      res.on("data", chunk => {
        bytes += chunk.length;
        if (bytes > 1024*1024) { req.destroy(new Error("Evidence response too large")); return; }
        chunks.push(chunk);
      });
      res.on("error", reject);
      res.on("end", () => resolve(new Response([204,205,304].includes(res.statusCode) ? null : Buffer.concat(chunks), { status: res.statusCode || 502 })));
    });
    const timer = setTimeout(() => req.destroy(new Error("Evidence request timed out")), 10000);
    req.on("close", () => clearTimeout(timer));
    req.on("error", reject);
    req.end();
  });
}
