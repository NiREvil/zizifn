import { execFileSync } from "node:child_process";
import { copyFile, mkdir, rm, stat } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const workerOut = path.join(root, "dist", "worker.js");
const pagesDir = path.join(root, "dist-pages");
const pagesWorker = path.join(pagesDir, "_worker.js");

// Reuse the regular obfuscated build so Pages ships the exact same
// artifact as the Worker deployment and the copy-paste release.
execFileSync(process.execPath, [path.join(root, "scripts", "build-obfuscated.mjs")], {
  stdio: "inherit",
});

// Pages serves everything in the output directory as public static
// assets, so it must contain only _worker.js — never the sources.
await rm(pagesDir, { recursive: true, force: true });
await mkdir(pagesDir, { recursive: true });
await copyFile(workerOut, pagesWorker);

const size = (await stat(pagesWorker)).size;
console.log(`[build:pages] ${size} bytes -> ${pagesWorker}`);
