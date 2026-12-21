// Runs after `next build`: lists every exported file and writes it into out/sw.js
// so the whole app is cached for offline use on first visit.
import { createHash } from "node:crypto";
import { readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { join, relative, sep } from "node:path";

const OUT = process.env.SW_OUT_DIR ?? "out";
const SKIP = new Set(["sw.js", "404.html", "README.md"]);

function walk(dir) {
  return readdirSync(dir).flatMap((name) => {
    const full = join(dir, name);
    return statSync(full).isDirectory() ? walk(full) : [full];
  });
}

const files = walk(OUT)
  .map((f) => relative(OUT, f).split(sep).join("/"))
  .filter((f) => !SKIP.has(f))
  .filter((f) => f !== "data/README.md")
  .sort();

// Pages are cached as "dir/" (the URL browsers request), not "dir/index.html".
const urls = files.map((f) => (f === "index.html" ? "./" : f.endsWith("/index.html") ? f.slice(0, -10) : f));
const unique = [...new Set(urls)];

const hash = createHash("sha256");
for (const f of files) hash.update(f).update(readFileSync(join(OUT, f)));
const version = hash.digest("hex").slice(0, 12);

const sw = readFileSync(join("public", "sw.js"), "utf8")
  .replace('const VERSION = "__VERSION__";', `const VERSION = "${version}";`)
  .replace("const PRECACHE = __PRECACHE__;", `const PRECACHE = ${JSON.stringify(unique)};`);
if (sw.includes("__VERSION__") || sw.includes("__PRECACHE__")) {
  throw new Error("sw.js placeholders were not replaced");
}
writeFileSync(join(OUT, "sw.js"), sw);
console.log(`sw.js: precaching ${unique.length} files, version ${version}`);
