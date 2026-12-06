import { build } from "esbuild";
import JavaScriptObfuscator from "javascript-obfuscator";
import { randomInt } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const entry = path.join(root, "index.js");
const distDir = path.join(root, "dist");
const plainOut = path.join(distDir, "bundle.plain.js");
const finalOut = path.join(distDir, "worker.js");

const seed = randomInt(0, 2 ** 31 - 1);
const splitChunk = randomInt(8, 11);
console.log(`[build] seed=${seed} splitStringsChunkLength=${splitChunk}`);

await mkdir(distDir, { recursive: true });

const result = await build({
  entryPoints: [entry],
  bundle: true,
  platform: "neutral",
  format: "esm",
  target: "es2022",
  external: ["cloudflare:sockets"],
  outfile: plainOut,
  logLevel: "info",
});

if (result.errors.length > 0) {
  console.error(result.errors);
  process.exit(1);
}

const { readFile, stat } = await import("node:fs/promises");
const plainCode = await readFile(plainOut, "utf8");
const plainSize = (await stat(plainOut)).size;
console.log(`[build] plain bundle: ${plainSize} bytes`);

const obfuscated = JavaScriptObfuscator.obfuscate(plainCode, {
  seed,
  compact: true,
  target: "browser",
  identifierNamesGenerator: "hexadecimal",
  renameGlobals: true,
  stringArray: true,
  stringArrayRotate: true,
  stringArrayShuffle: true,
  stringArrayEncoding: ["base64", "rc4"],
  stringArrayThreshold: 1,
  stringArrayCallsTransform: true,
  stringArrayWrappersCount: 5,
  stringArrayWrappersChainedCalls: true,
  stringArrayWrappersParametersMaxCount: 5,
  stringArrayWrappersType: "function",
  splitStrings: true,
  splitStringsChunkLength: splitChunk,
  controlFlowFlattening: true,
  controlFlowFlatteningThreshold: 0.7,
  deadCodeInjection: true,
  deadCodeInjectionThreshold: 0.2,
  numbersToExpressions: true,
  transformObjectKeys: true,
  unicodeEscapeSequence: false,
  selfDefending: false,
  debugProtection: false,
  disableConsoleOutput: false,
}).getObfuscatedCode();

await writeFile(finalOut, obfuscated, "utf8");
const finalSize = (await stat(finalOut)).size;
console.log(`[build] obfuscated worker: ${finalSize} bytes -> ${finalOut}`);
