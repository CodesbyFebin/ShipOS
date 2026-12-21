import { randomUUID } from "node:crypto";
import { systemDb } from "@/lib/db";
import { workspaceContext } from "./workspace-context";
import { workspaceAccounts } from "./security.mjs";
import { runPipeline } from "./pipeline";
import { runAuditJob } from "./repo-auditor";
import { runUpgrade } from "./upgrader";
import { runOptimizeJob } from "./optimizer";
import { isDemoStyle, isDemoTarget, isDemoVoice, runDemoJob } from "./demo-runner";

const LEASE_MS = 5 * 60_000;
const MAX_ATTEMPTS = 3;
const queues = ["shipProject", "auditJob", "upgradeJob", "optimizeJob", "demoJob"] as const;
type Queue = typeof queues[number];
const globals = globalThis as typeof globalThis & { shiposWorker?: ReturnType<typeof setInterval>; shiposBusy?: boolean };
export async function processQueuedJob() {
  // The worker is active only in explicitly configured deployments. Legacy rows never enter a hosted tenant.
  const tenants = [...new Set(workspaceAccounts().map(a => a.tenant))];
  if (process.env.SHIPOS_LOCAL_DEMO === "1" && !process.env.SHIPOS_WORKSPACES) tenants.push("main");
  if (!tenants.length) return;
  for (const queue of queues) {
    // All queue tables deliberately share these lease/status fields.
    const model = systemDb[queue] as typeof systemDb.shipProject;
    const now = new Date();
    const available = { status: "processing", tenantId: { in: tenants }, OR: [{ leaseUntil: null }, { leaseUntil: { lte: now } }] };
    await model.updateMany({ where: { ...available, attempts: { gte: MAX_ATTEMPTS } }, data: {
      status: "error", error: "Worker interrupted too many times; submit again.", leaseId: null, leaseUntil: null,
    } });
    const job = await model.findFirst({ where: { ...available, attempts: { lt: MAX_ATTEMPTS },
      AND: [{ OR: [{ nextAttemptAt: null }, { nextAttemptAt: { lte: now } }] }] },
      orderBy: { createdAt: "asc" } });
    if (!job) continue;
    const lease = randomUUID();
    const claimed = await model.updateMany({ where: { ...available, id: job.id, attempts: job.attempts },
      data: { leaseId: lease, leaseUntil: new Date(Date.now()+LEASE_MS), attempts: { increment: 1 }, stage: "queued", error: null } });
    if (claimed.count !== 1) continue;
    const heartbeat = setInterval(() => {
      void model.updateMany({ where: { id: job.id, leaseId: lease, status: "processing" },
        data: { leaseUntil: new Date(Date.now()+LEASE_MS) } }).catch(() => {});
    }, 30_000);
    heartbeat.unref();
    try {
      await workspaceContext.run({ tenant: job.tenantId, role: "OWNER", demo: job.tenantId === "main", lease }, async () => {
        await execute(queue, job.id, job.repoUrl, job.preset);
      });
    } catch (error) { console.error("[shipos worker]", error instanceof Error ? error.name : "job error"); }
    finally {
      clearInterval(heartbeat);
      // A handled engine failure is retried with capped backoff; an abandoned claim is recoverable after restart.
      const result = await model.findFirst({ where: { id: job.id, leaseId: lease } });
      if (result) {
        const retry = result.status !== "ready" && result.attempts < MAX_ATTEMPTS;
        await model.updateMany({ where: { id: job.id, leaseId: lease }, data: {
          leaseId: null, leaseUntil: null, ...(retry ? { status: "processing", stage: "queued",
            nextAttemptAt: new Date(Date.now() + result.attempts * 30_000) } : result.status === "processing" ?
            { status: "error", error: "Worker did not finish" } : {}),
        } });
      }
    }
    return; // bounded concurrency: one job per process
  }
}
async function execute(queue: Queue, id: string, url: string, preset: string) {
  if (queue === "shipProject") return runPipeline(id, url, preset);
  if (queue === "upgradeJob") return runUpgrade(id, url);
  if (queue === "optimizeJob") return runOptimizeJob(id, url);
  if (queue === "auditJob") {
    const row = await systemDb.auditJob.findUniqueOrThrow({ where: { id } });
    return runAuditJob(id, url, row.strictness === "lenient" || row.strictness === "strict" ? row.strictness : "balanced");
  }
  const row = await systemDb.demoJob.findUniqueOrThrow({ where: { id } });
  return runDemoJob(id, url, { targetSeconds: isDemoTarget(row.targetSeconds) ? row.targetSeconds : 300,
    style: isDemoStyle(row.style) ? row.style : "launch", voice: isDemoVoice(row.voice) ? row.voice : "authoritative" });
}
export function startJobWorker() {
  if (globals.shiposWorker) return;
  const tick = async () => {
    if (globals.shiposBusy) return;
    globals.shiposBusy = true;
    try {
      await processQueuedJob();
      await systemDb.rateBucket.deleteMany({ where: { expiresAt: { lt: new Date() } } });
    } catch (error) { console.error("[shipos worker]", error instanceof Error ? error.name : "worker error"); }
    finally { globals.shiposBusy = false; }
  };
  globals.shiposWorker = setInterval(() => void tick(), 2000);
  globals.shiposWorker.unref();
  void tick();
}
