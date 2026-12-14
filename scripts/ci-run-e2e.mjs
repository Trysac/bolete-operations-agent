// Runs `npm run e2e` when package.json defines it; otherwise prints a skip notice and succeeds.
import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import path from "node:path";

const ROOT = path.resolve(import.meta.dirname, "..");
const pkg = JSON.parse(readFileSync(path.join(ROOT, "package.json"), "utf8"));
if (!pkg.scripts?.e2e) {
  process.stdout.write("e2e: SKIPPED, package.json has no `e2e` script yet\n");
  process.exit(0);
}
const r = spawnSync("npm", ["run", "e2e"], {
  cwd: ROOT,
  stdio: "inherit",
  shell: process.platform === "win32",
});
process.exit(r.status ?? 1);
