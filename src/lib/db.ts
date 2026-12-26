import { PrismaClient } from "@prisma/client";
import { currentWorkspace } from "./shipos/workspace-context";

const globals = globalThis as typeof globalThis & { shiposPrisma?: PrismaClient };
/** Explicit system-only client for authentication, durable queue and verified webhooks. */
export const systemDb = globals.shiposPrisma ??= new PrismaClient();
const tenantModels = new Set(["ShipProject", "UpgradeJob", "AuditJob", "ScheduledAudit", "ApiKey", "TeamMember", "RenderJob", "OptimizeJob", "DemoJob", "Feedback", "EvidenceReceipt"]);
const jobModels = new Set(["ShipProject", "UpgradeJob", "AuditJob", "OptimizeJob", "DemoJob"]);
const whereOperations = new Set(["findUnique","findUniqueOrThrow","findFirst","findFirstOrThrow","findMany","count","aggregate","groupBy","update","updateMany","delete","deleteMany"]);
/** All application data access is scoped, including cached ingestion and nested demo jobs. */
export const db = systemDb.$extends({
  query: {
    $allModels: {
      async $allOperations({ model, operation, args, query }) {
        const scope = currentWorkspace();
        // The schema contains no nested relations: client callers cannot override tenantId.
        const a = (args ?? {}) as Record<string, any>;
        if (tenantModels.has(model)) {
          if (whereOperations.has(operation)) {
            a.where = { ...a.where, tenantId: scope.tenant };
            // A stale worker cannot write after another worker has reclaimed its job.
            if (scope.lease && jobModels.has(model) && ["update", "updateMany"].includes(operation)) {
              a.where.leaseId = scope.lease;
            }
          } else if (operation === "create") a.data = { ...a.data, tenantId: scope.tenant };
          else throw new Error(`Unsupported tenant operation: ${operation}`);
          if (["update", "updateMany"].includes(operation) && "tenantId" in a.data) throw new Error("Cannot transfer workspace data");
        } else if (model === "ProState") {
          if (whereOperations.has(operation)) a.where = { ...a.where, id: scope.tenant };
          else if (operation === "create") a.data = { ...a.data, id: scope.tenant };
          else if (operation === "upsert") {
            a.where = { id: scope.tenant };
            a.create = { ...a.create, id: scope.tenant };
          } else throw new Error("Unsupported licence operation");
        } else if (model === "GpuQuota" && scope.demo) {
          // Simulated quota belongs exclusively to the local demonstration.
        } else throw new Error("System model access denied");
        return query(a as typeof args);
      },
    },
  },
});
