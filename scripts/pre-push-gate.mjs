// Pre-push gate: no push without a green `make ci`. Skips the rerun when devlog/ci.jsonl already
// holds a green, clean `ci` run for the current HEAD.
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";

const ROOT = path.resolve(import.meta.dirname, "..");
const head = spawnSync("git", ["rev-parse", "--short", "HEAD"], {
  cwd: ROOT,
  encoding: "utf8",
}).stdout.trim();
const ledger = path.join(ROOT, "devlog", "ci.jsonl");
const runs = existsSync(ledger)
  ? readFileSync(ledger, "utf8")
      .split("\n")
      .filter(Boolean)
      .map((l) => JSON.parse(l))
  : [];
const covered = runs.find(
  (r) => r.target === "ci" && r.sha === head && r.conclusion === "success" && r.clean === true,
);
if (covered) {
  process.stdout.write(`pre-push: ${head} covered by ci run ${covered.at}\n`);
  process.exit(0);
}
process.stdout.write(`pre-push: running make ci for ${head}\n`);
const r = spawnSync(process.env.MAKE || "make", ["ci"], {
  cwd: ROOT,
  stdio: "inherit",
  shell: process.platform === "win32",
});
process.exit(r.status ?? 1);
