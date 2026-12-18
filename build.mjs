// Tiny static site builder. No dependencies.
// src/pages/*.html + src/partials/*.html + src/css + src/js + src/static  ->  dist/
import { readFileSync, writeFileSync, mkdirSync, rmSync, cpSync, readdirSync, existsSync, statSync } from "node:fs";
import { createHash } from "node:crypto";
import { join, extname } from "node:path";

const root = new URL(".", import.meta.url).pathname;
const src = join(root, "src");
const out = join(root, "dist");
const config = JSON.parse(readFileSync(join(root, "site.config.json"), "utf8"));
const year = new Date().getFullYear();
const today = new Date().toISOString().slice(0, 10);

// --- --todos: list every TODO marker and config placeholder, then stop
function walk(dir) {
  return readdirSync(dir).flatMap((f) => {
    const p = join(dir, f);
    return statSync(p).isDirectory() ? walk(p) : [p];
  });
}
if (process.argv.includes("--todos")) {
  for (const key of config.todo ?? []) console.log(`site.config.json  ${key} = ${config[key]}`);
  for (const dir of [src])
    for (const f of walk(dir)) {
      if (!/\.(html|css|js|txt|json|webmanifest)$/.test(f) && !f.endsWith("security.txt")) continue;
      readFileSync(f, "utf8").split("\n").forEach((line, i) => {
        if (line.includes("TODO")) console.log(`${f.replace(root, "")}:${i + 1}  ${line.trim()}`);
      });
    }
  process.exit(0);
}

rmSync(out, { recursive: true, force: true });
mkdirSync(out, { recursive: true });

// --- static files (copied as is, including dot folders)
cpSync(join(src, "static"), out, { recursive: true });

// --- css and js: minify lightly and add a content hash to the file name
const assetMap = {};
for (const [dir, ext] of [["css", ".css"], ["js", ".js"]]) {
  mkdirSync(join(out, dir), { recursive: true });
  for (const f of readdirSync(join(src, dir))) {
    let body = readFileSync(join(src, dir, f), "utf8");
    if (ext === ".css") body = body.replace(/\/\*[\s\S]*?\*\//g, "").replace(/\s+/g, " ").replace(/\s*([{};,])\s*/g, "$1").replace(/;}/g, "}");
    const hash = createHash("sha256").update(body).digest("hex").slice(0, 10);
    const name = f.replace(ext, `.${hash}${ext}`);
    writeFileSync(join(out, dir, name), body);
    assetMap[`/${dir}/${f}`] = `/${dir}/${name}`;
  }
}

// --- templating
const partial = (n) => readFileSync(join(src, "partials", `${n}.html`), "utf8");
const layout = partial("layout");
const header = partial("header");
const footer = partial("footer");

function fill(tpl, vars) {
  return tpl.replace(/\{\{(\w+)\}\}/g, (m, k) => {
    if (k in vars) return vars[k];
    if (k in config) return config[k];
    throw new Error(`Unknown placeholder {{${k}}}`);
  });
}
function parsePage(raw) {
  const m = raw.match(/^---\n([\s\S]*?)\n---\n([\s\S]*)$/);
  if (!m) throw new Error("Page is missing front matter");
  const meta = Object.fromEntries(m[1].split("\n").map((l) => [l.slice(0, l.indexOf(":")).trim(), l.slice(l.indexOf(":") + 1).trim()]));
  return { meta, body: m[2] };
}

const pages = [];
for (const f of readdirSync(join(src, "pages")).filter((f) => f.endsWith(".html"))) {
  const { meta, body } = parsePage(readFileSync(join(src, "pages", f), "utf8"));
  const nav = meta.nav ?? "";
  const hdr = header.replace(/ data-nav="(\w+)"/g, (m, k) => (k === nav ? ' aria-current="page"' : ""));
  const scripts = (meta.scripts ?? "nav").split(",").map((s) => s.trim()).filter(Boolean);
  const scriptTags = scripts
    .map((s) => `<script src="/js/${s}.js" defer></script>`)
    .join("\n");
  const ftr = fill(footer, { year });
  let html = fill(layout, {
    title: meta.title,
    description: meta.description,
    path: meta.path === "/" ? "" : meta.path,
    robots: meta.noindex ? '<meta name="robots" content="noindex">' : "",
    header: hdr,
    footer: ftr,
    scripts: scriptTags,
    content: fill(body, {}),
  });
  html = html.replace(/\/(css|js)\/[\w-]+\.(css|js)/g, (m) => assetMap[m] ?? m);
  const file = meta.file ?? (meta.path === "/" ? "index.html" : `${meta.path.slice(1)}.html`);
  writeFileSync(join(out, file), html);
  if (!meta.noindex) pages.push(meta.path);
}

// --- sitemap
const urls = pages
  .sort()
  .map((p) => `  <url><loc>${config.siteUrl}${p === "/" ? "/" : p}</loc><lastmod>${today}</lastmod></url>`)
  .join("\n");
writeFileSync(join(out, "sitemap.xml"), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`);

for (const key of config.todo ?? []) console.warn(`TODO  site.config.json "${key}" is a placeholder: ${config[key]}`);
console.log(`Built ${pages.length} indexed pages into dist/`);
