import fs from "node:fs/promises";
import path from "node:path";
import crypto from "node:crypto";
import { pathToFileURL } from "node:url";
import yaml from "js-yaml";
import * as cheerio from "cheerio";
import pdf from "pdf-parse";
import { embed, getDenseVectorField, getIndex } from "./pinecone.js";

const TOPIC_ALIASES = {
  land_records: "land_records",
  ration_card: "ration_card",
  schemes: "schemes",
  citizen_services: "schemes",
  social_schemes: "schemes",
  agriculture_schemes: "schemes",
  government_services: "schemes",
};

async function loadConfig(configPath) {
  const resolved = path.resolve(configPath);
  if (resolved.toLowerCase().endsWith(".js")) {
    const module = await import(
      `${pathToFileURL(resolved).href}?t=${Date.now()}`
    );
    return { sources: module.sources || module.default };
  }
  return yaml.load(await fs.readFile(resolved, "utf8"));
}
function htmlText(html) {
  const $ = cheerio.load(html);
  $("script,style,nav,footer,header,noscript").remove();
  return $("body")
    .text()
    .replace(/[ \t]+/g, " ")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}
function chunkText(text, max = 900, overlap = 150) {
  const paras = text
    .split(/\n\s*\n/)
    .map((x) => x.trim())
    .filter(Boolean);
  const chunks = [];
  let cur = "";
  for (const p of paras) {
    const units =
      p.length <= max
        ? [p]
        : p
            .split(/(?<=[.!?।])\s+/)
            .flatMap((s) =>
              s.length <= max
                ? [s]
                : s.match(new RegExp(".{1," + max + "}", "gs")) || [],
            );
    for (const u of units) {
      if (cur && cur.length + u.length + 1 > max) {
        chunks.push(cur);
        const maxTail = Math.max(0, Math.min(overlap, max - u.length - 1));
        const rawTail = maxTail > 0 ? cur.slice(-maxTail) : "";
        const tail = rawTail.includes(" ")
          ? rawTail.slice(rawTail.indexOf(" ") + 1)
          : rawTail;
        cur = tail ? `${tail} ${u}` : u;
      } else {
        cur = cur ? `${cur}\n${u}` : u;
      }
    }
  }
  if (cur) chunks.push(cur);
  return chunks;
}

function assertAllowedUrl(rawUrl) {
  const parsed = new URL(rawUrl);
  if (parsed.protocol !== "https:")
    throw new Error(`Only HTTPS source URLs are allowed: ${rawUrl}`);
  if (!/\.(gov\.in|nic\.in)$/i.test(parsed.hostname))
    throw new Error(`Non-government domain rejected: ${rawUrl}`);
}
async function sourceText(s, projectRoot) {
  if (s.path) {
    const root = path.resolve(projectRoot);
    const resolved = path.resolve(root, s.path);
    const rel = path.relative(root, resolved);
    if (rel.startsWith("..") || path.isAbsolute(rel))
      throw new Error(`Local source path outside project root rejected: ${s.path}`);
    const b = await fs.readFile(resolved);
    if (s.path.toLowerCase().endsWith(".pdf")) return (await pdf(b)).text;
    return s.path.match(/\.html?$/i)
      ? htmlText(b.toString("utf8"))
      : b.toString("utf8");
  }
  const r = await fetch(s.url, {
    headers: { "user-agent": "haryana-sahayak/1.0" },
    redirect: "follow",
    signal: AbortSignal.timeout(30000),
  });
  if (!r.ok) throw new Error(`${s.url}: HTTP ${r.status}`);
  if (r.url) assertAllowedUrl(r.url);
  const type = r.headers.get("content-type") || "";
  const b = Buffer.from(await r.arrayBuffer());
  if (type.includes("pdf") || (r.url || s.url).toLowerCase().endsWith(".pdf"))
    return (await pdf(b)).text;
  return htmlText(b.toString("utf8"));
}
export async function ingest(configPath = "data/sources.js", deps = {}) {
  const loadIndex = deps.getIndex || getIndex;
  const createEmbeddings = deps.embed || embed;
  const loadDenseField = deps.getDenseVectorField || getDenseVectorField;
  const fetchText = deps.sourceText || sourceText;
  const config = await loadConfig(configPath);
  const configuredSources = config?.sources || config;
  if (!Array.isArray(configuredSources) || !configuredSources.length)
    throw new Error(
      "No sources configured. Add verified official sources to data/sources.js.",
    );
  const resolvedConfig = path.resolve(configPath);
  const projectRoot = path.resolve(path.dirname(resolvedConfig), "..");
  const index = await loadIndex();
  const denseField = await loadDenseField();
  const now = new Date().toISOString();
  const failures = [];
  let succeeded = 0;
  for (const s of configuredSources) {
    const topic = TOPIC_ALIASES[s.topic];
    if (
      !s.title ||
      !topic ||
      (!s.url && !s.path) ||
      !/^\d{4}-\d{2}-\d{2}$/.test(s.verified_on || "")
    )
      throw new Error(
        "Each source needs title, a supported topic, url or path, and verified_on (YYYY-MM-DD).",
      );
    if (s.url) assertAllowedUrl(s.url);
    const ref = s.url || s.path;
    const key = crypto
      .createHash("sha1")
      .update(ref)
      .digest("hex")
      .slice(0, 12);
    try {
      const text = await fetchText(s, projectRoot);
      const chunks = chunkText(text);
      if (!chunks.length) {
        console.warn(`${s.title}: skipped (no extractable text)`);
        failures.push({ title: s.title, ref, error: "No extractable text" });
        continue;
      }
      let token;
      const oldIds = [];
      do {
        const page = await index.documents.list({
          prefix: `${key}#`,
          paginationToken: token,
        });
        oldIds.push(...(page.documents || []).map((document) => document._id));
        token = page.pagination?.next;
      } while (token);
      for (let j = 0; j < oldIds.length; j += 1000)
        await index.documents.delete({ ids: oldIds.slice(j, j + 1000) });
      for (let i = 0; i < chunks.length; i += 48) {
        const batch = chunks.slice(i, i + 48);
        const vectors = await createEmbeddings(batch, "passage");
        await index.documents.upsert({
          documents: batch.map((chunk, j) => ({
            _id: `${key}#${i + j}`,
            [denseField]: vectors[j],
            text: chunk,
            url: ref,
            title: s.title,
            topic,
            dept: s.dept || "",
            verified_on: s.verified_on,
            fetched_at: now,
          })),
        });
      }
      succeeded += 1;
      console.log(`${s.title}: indexed ${chunks.length} chunks`);
    } catch (error) {
      console.error(`${s.title}: failed (${error.message})`);
      failures.push({ title: s.title, ref, error: error.message });
    }
  }
  if (failures.length) {
    console.warn(
      `Ingestion finished with ${succeeded}/${configuredSources.length} succeeded and ${failures.length} failed.`,
    );
  }
  if (succeeded === 0) {
    throw new Error(
      `Ingestion failed for all ${configuredSources.length} sources.`,
    );
  }
  return { succeeded, failed: failures.length, failures };
}
export { chunkText, assertAllowedUrl };
