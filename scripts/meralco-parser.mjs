// Pure parsing helpers for Meralco rate advisories. No I/O, so they can be unit tested.

const MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

/** Plausible residential all-in range (PHP/kWh). Anything outside is treated as a mis-parse. */
export const RATE_MIN = 5;
export const RATE_MAX = 40;

/** Strip tags/scripts and collapse whitespace so regexes see plain sentences. */
export function htmlToText(html) {
  return html
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&#8369;|&#x20b1;/gi, '₱')
    .replace(/&amp;/gi, '&')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Meralco's "Rates At A Glance" box, e.g.
 * "December Residential Rate 15.59 pesos per kilowatt-hour ₱ 15.59 15.59 /kWh".
 * Returns { ratePerKwh, month, year } or null. The year is taken from a nearby
 * "December 2026" mention, else the year that puts the month closest to `now`.
 */
export function extractGlanceRate(text, now = new Date()) {
  const re = new RegExp(
    `\\b(${MONTHS.join('|')})\\s+Residential\\s+Rate\\s+(\\d{1,2}\\.\\d{2,4})\\s*(?:pesos?|PHP|₱)?\\s*(?:per|\\/)\\s*(?:kilowatt-hour|kWh)`,
    'i',
  );
  const m = text.match(re);
  if (!m) return null;
  const ratePerKwh = Number(m[2]);
  if (!(ratePerKwh >= RATE_MIN && ratePerKwh <= RATE_MAX)) return null;
  const month = MONTHS.find((name) => name.toLowerCase() === m[1].toLowerCase());
  const stated = text.match(new RegExp(`\\b${month}\\s+(\\d{4})\\b`));
  return { ratePerKwh, month, year: stated ? Number(stated[1]) : nearestYear(month, now) };
}

/** Year in which `month` falls closest to `now` (handles December/January turnovers). */
export function nearestYear(month, now = new Date()) {
  const idx = MONTHS.indexOf(month);
  const y = now.getFullYear();
  const options = [y - 1, y, y + 1];
  const dist = (year) => Math.abs(new Date(year, idx, 15).getTime() - now.getTime());
  return options.reduce((best, year) => (dist(year) < dist(best) ? year : best));
}

/** Try every known page format, most specific first. */
export function extractAnyRate(text, now = new Date()) {
  return extractGlanceRate(text, now) ?? extractRate(text);
}

/**
 * Find the overall typical-household rate in advisory text, e.g.
 * "...the overall rate for a typical household ... to P15.5510 per kWh from P15.0615 per kWh last month."
 * Looks only inside sentences that mention "typical household" or "overall rate",
 * and takes the first plausible amount "per kWh" that is not the old rate ("from P…").
 * Returns { ratePerKwh, month, year } or null.
 */
export function extractRate(text) {
  const sentences = text.split(/(?<=[.!?])\s+(?=[A-Z₱])/);
  for (const sentence of sentences) {
    if (!/typical\s+(residential\s+)?(household|customer)|overall\s+rate/i.test(sentence)) continue;
    // Advisories usually state the adjustment first ("P0.4895 per kWh"), then the new rate,
    // then the old one ("from P15.0615 per kWh"). Skip out-of-range amounts and "from" amounts.
    const amounts = [...sentence.matchAll(/(?:₱|PHP|Php|P)\s?(\d{1,2}\.\d{2,4})\s*(?:\/|per)\s*kWh/gi)];
    const chosen = amounts.find((m) => {
      const value = Number(m[1]);
      const before = sentence.slice(0, m.index);
      return value >= RATE_MIN && value <= RATE_MAX && !/\bfrom\s*$/i.test(before);
    });
    if (!chosen) continue;
    const ratePerKwh = Number(chosen[1]);
    const when = findMonth(sentence) ?? findMonth(text);
    return { ratePerKwh, month: when?.month ?? null, year: when?.year ?? null };
  }
  return null;
}

/** Month mention, e.g. "December 2026" (preferred) or "this December". */
export function findMonth(text) {
  const names = MONTHS.join('|');
  // Prefer an explicit "Month YYYY"; fall back to a bare month name.
  const withYear = text.match(new RegExp(`\\b(${names})\\s+(\\d{4})\\b`));
  if (withYear) return { month: withYear[1], year: Number(withYear[2]) };
  const bare = text.match(new RegExp(`\\b(${names})\\b`));
  return bare ? { month: bare[1], year: null } : null;
}

/** "Dec 2026" style label; falls back to the given date's year when the text has none. */
export function formatLabel(found, now = new Date()) {
  if (!found.month) return '';
  const year = found.year ?? now.getFullYear();
  return `${found.month.slice(0, 3)} ${year}`;
}

/** Absolute URLs of links on a listing page that look like rate advisories. */
export function findAdvisoryLinks(html, baseUrl) {
  const links = new Set();
  for (const m of html.matchAll(/href="([^"#]+)"/gi)) {
    const href = m[1];
    if (!/rate/i.test(href) || /\.(pdf|jpg|png)$/i.test(href)) continue;
    try {
      links.add(new URL(href, baseUrl).toString());
    } catch {
      /* ignore malformed hrefs */
    }
  }
  return [...links];
}
