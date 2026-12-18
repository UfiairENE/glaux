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


// --- structured data (JSON-LD) for search engines and AI assistants
const txt = (s) => s.replace(/<!--[\s\S]*?-->/g, "").replace(/<[^>]+>/g, "").replace(/&amp;/g, "&").replace(/&nbsp;/g, " ").replace(/&middot;/g, "·").replace(/&mdash;/g, "—").replace(/&rsquo;|&#39;/g, "'").replace(/&quot;/g, '"').replace(/\s+/g, " ").trim();
const linkedinReal = !(config.todo ?? []).includes("linkedin");
const orgId = `${config.siteUrl}/#org`;
const serviceList = [];
{
  const sv = readFileSync(join(src, "pages", "services.html"), "utf8");
  for (const m of sv.matchAll(/<li class="svc" id="([\w-]+)">\s*<h3>([\s\S]*?)<\/h3>\s*<ul>([\s\S]*?)<\/ul>/g))
    serviceList.push({ id: m[1], name: txt(m[2]), bullets: [...m[3].matchAll(/<li>([\s\S]*?)<\/li>/g)].map((x) => txt(x[1])) });
}
const orgNode = {
  "@type": "Organization",
  "@id": orgId,
  name: "GlauxSec",
  url: config.siteUrl + "/",
  logo: `${config.siteUrl}/android-chrome-512x512.png`,
  image: `${config.siteUrl}/img/og.png`,
  email: config.email,
  slogan: "Setting the standard for security in the cloud and AI era.",
  description: "GlauxSec is a security firm for applications and AI agents: penetration testing and red teaming, source code audits, managed application security, AI agent security, secure deployment and migration, incident forensics and post-quantum readiness.",
  areaServed: "Worldwide",
  knowsAbout: ["Penetration testing", "Red teaming", "Application security", "AI agent security", "AI Detection and Response (AIDR)", "Source code review", "Cloud security", "Digital forensics and incident response", "Post-quantum cryptography"],
  ...(linkedinReal ? { sameAs: [config.linkedin] } : {}),
  contactPoint: { "@type": "ContactPoint", contactType: "sales", email: config.email, url: `${config.siteUrl}/contact` },
  hasOfferCatalog: {
    "@type": "OfferCatalog",
    name: "GlauxSec security services",
    itemListElement: serviceList.map((s) => ({ "@type": "Offer", itemOffered: { "@type": "Service", name: s.name, url: `${config.siteUrl}/services#${s.id}`, provider: { "@id": orgId } } })),
  },
};
function schemaFor(meta, html) {
  const url = config.siteUrl + (meta.path === "/" ? "/" : meta.path);
  const graph = [orgNode, { "@type": "WebSite", "@id": `${config.siteUrl}/#website`, url: config.siteUrl + "/", name: "GlauxSec", publisher: { "@id": orgId }, inLanguage: "en" }];
  graph.push({ "@type": meta.path === "/about" ? "AboutPage" : meta.path === "/contact" ? "ContactPage" : "WebPage", "@id": `${url}#page`, url, name: meta.title, description: meta.description, isPartOf: { "@id": `${config.siteUrl}/#website` }, about: { "@id": orgId }, inLanguage: "en" });
  if (meta.path !== "/") graph.push({ "@type": "BreadcrumbList", itemListElement: [{ "@type": "ListItem", position: 1, name: "Home", item: config.siteUrl + "/" }, { "@type": "ListItem", position: 2, name: txt(meta.title.split("|")[0]), item: url }] });
  const faqs = [...html.matchAll(/<details class="faq-item">\s*<summary>([\s\S]*?)<\/summary>\s*([\s\S]*?)<\/details>/g)].map((m) => ({ "@type": "Question", name: txt(m[1]), acceptedAnswer: { "@type": "Answer", text: txt(m[2]) } }));
  if (faqs.length) graph.push({ "@type": "FAQPage", "@id": `${url}#faq`, mainEntity: faqs });
  if (meta.path === "/services") graph.push({ "@type": "ItemList", name: "GlauxSec services", itemListElement: serviceList.map((s, i) => ({ "@type": "ListItem", position: i + 1, item: { "@type": "Service", name: s.name, url: `${url}#${s.id}`, description: s.bullets.join(". ") + ".", provider: { "@id": orgId }, areaServed: "Worldwide" } })) });
  return `<script type="application/ld+json">${JSON.stringify({ "@context": "https://schema.org", "@graph": graph }).replace(/</g, "\\u003c")}</script>`;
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
  const bodyFilled = fill(body, {});
  let html = fill(layout, {
    schema: meta.noindex ? "" : schemaFor(meta, bodyFilled),
    title: meta.title,
    description: meta.description,
    path: meta.path === "/" ? "" : meta.path,
    robots: meta.noindex ? '<meta name="robots" content="noindex">' : "",
    header: hdr,
    footer: ftr,
    scripts: scriptTags,
    content: bodyFilled,
  });
  html = html.replace(/\/(css|js)\/[\w-]+\.(css|js)/g, (m) => assetMap[m] ?? m);
  const file = meta.file ?? (meta.path === "/" ? "index.html" : `${meta.path.slice(1)}.html`);
  writeFileSync(join(out, file), html);
  if (!meta.noindex) pages.push({ path: meta.path, mod: statSync(join(src, "pages", f)).mtime.toISOString().slice(0, 10) });
}

// --- sitemap
const urls = pages
  .sort((a, b) => a.path.localeCompare(b.path))
  .map((p) => `  <url><loc>${config.siteUrl}${p.path === "/" ? "/" : p.path}</loc><lastmod>${p.mod}</lastmod></url>`)
  .join("\n");
writeFileSync(join(out, "sitemap.xml"), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`);

for (const key of config.todo ?? []) console.warn(`TODO  site.config.json "${key}" is a placeholder: ${config[key]}`);
console.log(`Built ${pages.length} indexed pages into dist/`);
