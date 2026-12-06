/* Minimal static server — run: node server.js  → http://localhost:8123 */
const http = require("http");
const fs = require("fs");
const path = require("path");

// MONO_ROOT=dist PORT=8124 node server.js  → preview the built website
const ROOT = process.env.MONO_ROOT ? path.resolve(process.env.MONO_ROOT) : __dirname;
const PORT = +process.env.PORT || 8123;
const MIME = {
  ".html": "text/html", ".css": "text/css", ".js": "text/javascript",
  ".png": "image/png", ".jpg": "image/jpeg", ".mp4": "video/mp4",
  ".webm": "video/webm", ".webp": "image/webp", ".ico": "image/x-icon", ".json": "application/json", ".svg": "image/svg+xml",
};

http.createServer((req, res) => {
  // dev helper: POST a PNG blob to /snap to save it next to the project
  if (req.method === "POST" && req.url.startsWith("/snap")) {
    const sp = new URL(req.url, "http://x").searchParams;
    const name = (sp.get("n") || "snap").replace(/[^\w-]/g, "");
    const ext = sp.get("ext") === "svg" ? ".svg" : ".png";
    const chunks = [];
    req.on("data", c => chunks.push(c));
    req.on("end", () => {
      fs.mkdirSync(path.join(ROOT, "assets", "snaps"), { recursive: true });
      fs.writeFile(path.join(ROOT, "assets", "snaps", name + ext), Buffer.concat(chunks), () => {
        res.writeHead(200); res.end("ok");
      });
    });
    return;
  }
  let p = decodeURIComponent(req.url.split("?")[0]);
  if (p.endsWith("/")) p += "index.html";
  const file = path.join(ROOT, path.normalize(p));
  if (!file.startsWith(ROOT)) { res.writeHead(403); return res.end(); }
  fs.readFile(file, (err, data) => {
    if (err) { res.writeHead(404); return res.end("not found"); }
    // CORS: lets the Lighter Sleeve Studio (another localhost port) fetch exported SVGs
    res.writeHead(200, { "Content-Type": MIME[path.extname(file)] || "application/octet-stream", "Cache-Control": "no-store", "Access-Control-Allow-Origin": "*" });
    res.end(data);
  });
}).listen(PORT, () => console.log("MONO pattern engine → http://localhost:" + PORT));
