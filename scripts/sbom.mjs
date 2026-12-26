// CycloneDX 1.5 SBOM for the release. Versions come from the installed tree when
// it is there, so the file describes what actually ships, not the ranges.
import { existsSync, readFileSync } from "node:fs";

const pkg = JSON.parse(readFileSync("package.json", "utf8"));
const deps = { ...(pkg.dependencies ?? {}) };
const dev = { ...(pkg.devDependencies ?? {}) };
const names = [...new Set([...Object.keys(deps), ...Object.keys(dev)])].sort();

const components = names.map((name) => {
  let version = String(deps[name] ?? dev[name] ?? "").replace(/^[^\d]*/, "");
  const manifest = `node_modules/${name}/package.json`;
  if (existsSync(manifest)) {
    try {
      version = JSON.parse(readFileSync(manifest, "utf8")).version;
    } catch { /* keep the declared range */ }
  }
  const purl = `pkg:npm/${name.startsWith("@") ? encodeURIComponent(name) : name}@${version}`;
  return { type: "library", name, version, purl, "bom-ref": purl };
});

const bom = {
  bomFormat: "CycloneDX",
  specVersion: "1.5",
  version: 1,
  metadata: {
    timestamp: new Date().toISOString(),
    tools: [{ name: "shipos-sbom", version: pkg.version }],
    component: { type: "application", name: "shipos", version: pkg.version, purl: `pkg:npm/shipos@${pkg.version}` },
  },
  components,
};

console.log(JSON.stringify(bom, null, 2));
