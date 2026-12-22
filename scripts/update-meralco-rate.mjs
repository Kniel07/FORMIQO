#!/usr/bin/env node
// Checks Meralco's site for the latest typical-household rate and writes public/meralco-rate.json.
// Run by .github/workflows/meralco-rate.yml on a schedule. Exit codes:
//   0 = file written (or unchanged); 2 = rate not found (file left untouched).
import { readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { extractAnyRate, findAdvisoryLinks, formatLabel, htmlToText } from './meralco-parser.mjs';

const OUT = fileURLToPath(new URL('../public/meralco-rate.json', import.meta.url));
const LISTING_PAGES = [
  'https://company.meralco.com.ph/news-and-advisories',
  'https://company.meralco.com.ph/news-and-advisories/rates-archives',
];
const MAX_ARTICLES = 8;

async function get(url) {
  const res = await fetch(url, {
    headers: { 'User-Agent': 'Mozilla/5.0 (compatible; rate-checker/1.0)', Accept: 'text/html' },
    signal: AbortSignal.timeout(20_000),
  });
  if (!res.ok) throw new Error(`HTTP ${res.status} for ${url}`);
  return res.text();
}

/** Printed when nothing matched, so the parser can be adjusted to Meralco's real pages. */
function diagnose(url, html) {
  const text = htmlToText(html);
  const snippets = [...text.matchAll(/.{0,160}kWh.{0,80}/gi)].slice(0, 5).map((m) => m[0]);
  console.log(`[meralco:diag] ${url}: ${html.length} bytes HTML, ${text.length} chars text, ${snippets.length} "kWh" mentions`);
  snippets.forEach((s) => console.log(`[meralco:diag]   …${s}…`));
  if (text.length < 2000) console.log(`[meralco:diag]   very little text: page is probably rendered by JavaScript`);
}

async function findLatest() {
  for (const listing of LISTING_PAGES) {
    let html;
    try {
      html = await get(listing);
    } catch (err) {
      console.warn(`[meralco] ${err.message}`);
      continue;
    }
    diagnose(listing, html);
    // Listing pages usually show newest first; check the page itself, then its rate articles in order.
    const direct = extractAnyRate(htmlToText(html));
    if (direct) return { ...direct, sourceUrl: listing };
    const links = findAdvisoryLinks(html, listing).slice(0, MAX_ARTICLES);
    console.log(`[meralco:diag] ${links.length} rate-related links: ${links.join(' ')}`);
    for (const url of links) {
      try {
        const page = await get(url);
        const found = extractAnyRate(htmlToText(page));
        if (found) return { ...found, sourceUrl: url };
        diagnose(url, page);
      } catch (err) {
        console.warn(`[meralco] ${err.message}`);
      }
    }
  }
  return null;
}

const found = await findLatest();
if (!found) {
  console.error('[meralco] Could not find the current rate. Keeping the existing meralco-rate.json.');
  process.exit(2);
}

const previous = JSON.parse(await readFile(OUT, 'utf8').catch(() => '{}'));
const now = new Date();
const next = {
  ratePerKwh: found.ratePerKwh,
  label: formatLabel(found, now) || previous.label || '',
  sourceUrl: found.sourceUrl,
  checkedAt: now.toISOString(),
};
await writeFile(OUT, `${JSON.stringify(next, null, 2)}\n`);
console.log(
  previous.ratePerKwh === next.ratePerKwh
    ? `[meralco] Unchanged: ₱${next.ratePerKwh}/kWh (${next.label})`
    : `[meralco] Updated: ₱${previous.ratePerKwh ?? '?'} → ₱${next.ratePerKwh}/kWh (${next.label})`,
);
