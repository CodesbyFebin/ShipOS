import { DatabaseSync } from "node:sqlite";
export function migrateV2(db) {
  const tables = ["ShipProject","UpgradeJob","AuditJob","ScheduledAudit","ApiKey","TeamMember","RenderJob","OptimizeJob","DemoJob","Feedback"];
  const jobs = ["ShipProject","UpgradeJob","AuditJob","OptimizeJob","DemoJob"];
  const column = (table, name, type) => {
    const exists = db.prepare("SELECT 1 FROM sqlite_schema WHERE type='table' AND name=?").get(table);
    if (exists && !db.prepare(`PRAGMA table_info("${table}")`).all().some(c => c.name === name)) db.exec(`ALTER TABLE "${table}" ADD COLUMN "${name}" ${type}`);
  };
  db.exec("BEGIN IMMEDIATE");
  try {
    for (const table of tables) {
      column(table, "tenantId", "TEXT NOT NULL DEFAULT 'main'");
      if (db.prepare("SELECT 1 FROM sqlite_schema WHERE type='table' AND name=?").get(table))
        db.exec(`CREATE INDEX IF NOT EXISTS "${table}_tenantId_idx" ON "${table}"("tenantId")`);
    }
    for (const table of jobs) {
      column(table,"attempts","INTEGER NOT NULL DEFAULT 0");
      column(table,"leaseId","TEXT");
      column(table,"leaseUntil","DATETIME");
      column(table,"nextAttemptAt","DATETIME");
    }
    for (const key of ["stripeCustomerId","stripeSubscriptionId","stripePaymentId"]) column("ProState",key,"TEXT");
    column("ProState","stripeEventAt","INTEGER NOT NULL DEFAULT 0");
    column("ProState","verifiedPayment","BOOLEAN NOT NULL DEFAULT false");
    db.exec(`CREATE TABLE IF NOT EXISTS "RateBucket" ("id" TEXT NOT NULL PRIMARY KEY,"count" INTEGER NOT NULL DEFAULT 0,"expiresAt" DATETIME NOT NULL);
      CREATE TABLE IF NOT EXISTS "BillingEvent" ("id" TEXT NOT NULL PRIMARY KEY,"createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP);
      CREATE TABLE IF NOT EXISTS "BillingCheckout" ("id" TEXT NOT NULL PRIMARY KEY,"attemptId" TEXT NOT NULL,"plan" TEXT NOT NULL,"sessionId" TEXT,"createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP);
      CREATE UNIQUE INDEX IF NOT EXISTS "BillingCheckout_attemptId_key" ON "BillingCheckout"("attemptId");
      CREATE UNIQUE INDEX IF NOT EXISTS "BillingCheckout_sessionId_key" ON "BillingCheckout"("sessionId");`);
    db.exec("COMMIT");
  } catch (err) { db.exec("ROLLBACK"); throw err; }
}
if (process.argv[2]) {
  const db = new DatabaseSync(process.argv[2]);
  try { db.exec("PRAGMA busy_timeout=5000"); migrateV2(db); } finally { db.close(); }
}
