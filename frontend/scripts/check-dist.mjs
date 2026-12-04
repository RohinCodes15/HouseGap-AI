// Production builds must not contain development fixtures.
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";

const MARK = "FIXTURE - not data";
const hits = [];
(function walk(dir) {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) walk(p);
    else if (/\.(js|css|html|json|map)$/.test(name) && readFileSync(p, "utf8").includes(MARK)) hits.push(p);
  }
})("dist");

if (hits.length) {
  console.error(`check-dist: fixture marker found in:\n${hits.join("\n")}`);
  process.exit(1);
}
console.log("check-dist: no fixture marker in dist");
