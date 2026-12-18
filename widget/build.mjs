// Builds public/widget.js and public/widget-shot.js. Run: npm run build:widget
import { readFileSync } from "node:fs";
import path from "node:path";
import { gzipSync } from "node:zlib";
import { build } from "esbuild";

const root = path.resolve(import.meta.dirname, "..");
const MAX_WIDGET_KB = 20; // WGT-1

await build({
  absWorkingDir: root,
  entryPoints: { widget: "widget/src/index.ts", "widget-shot": "widget/src/shot.ts" },
  outdir: "public",
  bundle: true,
  minify: true,
  format: "iife",
  target: ["es2020", "safari15"],
  legalComments: "none",
  logLevel: "warning",
  banner: { js: "/* BugButton. Built from widget/src. Do not edit. */" },
});

const size = (name) => gzipSync(readFileSync(path.join(root, "public", name))).length / 1024;
const widget = size("widget.js");
console.log(`widget.js ${widget.toFixed(1)} KB, widget-shot.js ${size("widget-shot.js").toFixed(1)} KB, gzipped`);
if (widget > MAX_WIDGET_KB) {
  console.error(`widget.js must stay under ${MAX_WIDGET_KB} KB.`);
  process.exit(1);
}
