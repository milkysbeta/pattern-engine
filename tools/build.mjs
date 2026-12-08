// node tools/build.mjs  →  dist/  (landing page at /, the instrument at /app/)
// No dependencies. Used by the GitHub Pages workflow and the labs site.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const DIST = path.join(ROOT, "dist");
const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, "package.json"), "utf8"));

// app files that ship (no snaps, backups, dev launchers, or the 38 MB grain master)
const APP = ["index.html", "style.css", "js/app.js", "js/svgexport.js", "js/mirror-capture.js", "js/midi.js",
  "assets/mono.png", "assets/mono.ico", "assets/grain-540.mp4", "assets/art/kaleidoscope.png"];

const repo = (process.env.MONO_REPO || pkg.repository || "").replace(/\.git$/, "");
const labs = process.env.MONO_LABS || pkg.config?.labs || "";
const name = repo ? repo.split("/").pop() : pkg.name;

fs.rmSync(DIST, { recursive: true, force: true });
const copy = (src, dst) => { fs.mkdirSync(path.dirname(dst), { recursive: true }); fs.copyFileSync(src, dst); };

for (const f of APP) copy(path.join(ROOT, f), path.join(DIST, "app", f));
for (const f of fs.readdirSync(path.join(ROOT, "site"), { recursive: true })) {
  const src = path.join(ROOT, "site", f);
  if (fs.statSync(src).isFile()) copy(src, path.join(DIST, f));
}

// fill placeholders; links with no target are dropped rather than left dead
let html = fs.readFileSync(path.join(DIST, "index.html"), "utf8");
const drop = key => { html = html.replace(new RegExp(`\s*<a[^>]*href="\{\{${key}\}\}"[^>]*>[^<]*</a>`, "g"), ""); };
if (repo) html = html.replaceAll("{{REPO}}", repo); else { drop("REPO"); html = html.replace(/\s*<section class="run">[\s\S]*?<\/section>/, ""); }
if (labs) html = html.replaceAll("{{LABS}}", labs); else drop("LABS");
html = html.replaceAll("{{NAME}}", name);
fs.writeFileSync(path.join(DIST, "index.html"), html);
fs.writeFileSync(path.join(DIST, ".nojekyll"), "");

let bytes = 0, files = 0, biggest = 0;
for (const f of fs.readdirSync(DIST, { recursive: true })) {
  const s = fs.statSync(path.join(DIST, f)); if (s.isFile()) { files++; bytes += s.size; biggest = Math.max(biggest, s.size); }
}
if (biggest > 25 * 1024 * 1024) throw new Error("a file is over Cloudflare Pages' 25 MiB limit");
console.log(`dist/ → ${files} files, ${(bytes / 1048576).toFixed(1)} MB` + (repo ? "" : "  (no repository set: GitHub links hidden)"));
