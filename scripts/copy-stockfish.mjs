import fs from "node:fs";
import path from "node:path";

const root = process.cwd();
const srcDir = path.join(root, "node_modules", "stockfish", "src");
const destDir = path.join(root, "public", "stockfish");

const TARGET_FILES = [
  "stockfish-nnue-16-single.js",
  "stockfish-nnue-16-single.wasm",
  "stockfish-nnue-16-no-simd.js",
  "stockfish-nnue-16-no-simd.wasm",
];

try {
  if (!fs.existsSync(srcDir)) {
    console.log("[postinstall] stockfish/src not found, skipping copy.");
    process.exit(0);
  }
  fs.mkdirSync(destDir, { recursive: true });

  // Clean existing files
  for (const existing of fs.readdirSync(destDir)) {
    fs.rmSync(path.join(destDir, existing), { force: true });
  }

  for (const file of TARGET_FILES) {
    const src = path.join(srcDir, file);
    if (fs.existsSync(src)) {
      fs.copyFileSync(src, path.join(destDir, file));
    }
  }
  console.log("[postinstall] Stockfish assets ready:", fs.readdirSync(destDir));
} catch (err) {
  console.warn("[postinstall] Could not copy stockfish assets:", err?.message || err);
}
