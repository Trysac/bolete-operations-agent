// Records the demo flow (sample -> 3 cited contradictions -> cited answer) as docs/img/demo.gif.
// Needs ffmpeg on PATH and `npx playwright install chromium`. The raw video stays in .build-video/ (ignored).
import { spawn, spawnSync } from "node:child_process";
import { mkdirSync, readdirSync, rmSync, statSync } from "node:fs";
import path from "node:path";
import { chromium } from "@playwright/test";

const ROOT = path.resolve(import.meta.dirname, "..");
const PORT = 3419;
const BASE = `http://127.0.0.1:${PORT}`;
const VIDEO_DIR = path.join(ROOT, ".build-video");
const OUT = path.join(ROOT, "docs", "img", "demo.gif");
const shell = process.platform === "win32";

const env = {
  ...process.env,
  PORT: String(PORT),
  HOST: "127.0.0.1",
  BOLETE_AI_MODE: "demo",
  GEMINI_API_KEY: "",
};
const build = spawnSync("npm", ["run", "build:node"], { cwd: ROOT, stdio: "inherit", shell, env });
if (build.status !== 0) process.exit(build.status ?? 1);

rmSync(VIDEO_DIR, { recursive: true, force: true });
mkdirSync(VIDEO_DIR, { recursive: true });
mkdirSync(path.dirname(OUT), { recursive: true });

const server = spawn("node", [".output/server/index.mjs"], { cwd: ROOT, env, stdio: "inherit" });
const stopServer = () => {
  if (shell) spawnSync("taskkill", ["/pid", String(server.pid), "/t", "/f"]);
  else server.kill();
};

try {
  for (let i = 0; i < 60; i++) {
    try {
      if ((await fetch(`${BASE}/radiografia`)).ok) break;
    } catch {}
    await new Promise((r) => setTimeout(r, 500));
  }
  const browser = await chromium.launch();
  const context = await browser.newContext({
    viewport: { width: 1000, height: 700 },
    recordVideo: { dir: VIDEO_DIR, size: { width: 1000, height: 700 } },
  });
  const page = await context.newPage();
  const pause = (ms) => page.waitForTimeout(ms);
  await page.goto(`${BASE}/radiografia`);
  await pause(1200);
  await page.getByRole("button", { name: "Probar el agente (modo demo)" }).click();
  await page
    .getByRole("heading", { level: 1 })
    .filter({ hasText: "encontré 3 contradicciones" })
    .waitFor();
  await pause(1500);
  await page.mouse.wheel(0, 380);
  await pause(1800);
  await page.mouse.wheel(0, 380);
  await pause(1800);
  await page.locator("#ask-bolete").scrollIntoViewIfNeeded();
  await pause(800);
  await page.getByRole("button", { name: "¿Cuánto aceite pidió Bodega Sur?" }).click();
  await page.locator("#ask-answer").waitFor();
  await pause(300);
  await page.locator("#ask-answer").scrollIntoViewIfNeeded();
  await pause(3500);
  await context.close();
  await browser.close();

  const video = readdirSync(VIDEO_DIR).find((f) => f.endsWith(".webm"));
  if (!video) throw new Error("no video recorded");
  const src = path.join(VIDEO_DIR, video);
  const filters = "fps=9,scale=800:-1:flags=lanczos";
  const ff = spawnSync(
    "ffmpeg",
    [
      "-y",
      "-i",
      src,
      "-filter_complex",
      `[0:v]${filters},split[a][b];[a]palettegen=max_colors=96[p];[b][p]paletteuse=dither=bayer:bayer_scale=4`,
      OUT,
    ],
    { stdio: "inherit" },
  );
  if (ff.status !== 0) throw new Error("ffmpeg failed");
  console.log(`demo.gif: ${(statSync(OUT).size / 1024 / 1024).toFixed(2)} MB`);
} finally {
  stopServer();
  rmSync(VIDEO_DIR, { recursive: true, force: true });
}
