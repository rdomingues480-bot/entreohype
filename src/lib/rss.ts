import { XMLParser } from "fast-xml-parser";

export type FeedItem = {
  url: string;
  title: string;
  summary: string | null;
  image_url: string | null;
  author: string | null;
  published_at: string;
};

const parser = new XMLParser({ ignoreAttributes: false, attributeNamePrefix: "@_", cdataPropName: false });

function text(v: unknown): string {
  if (v == null) return "";
  if (typeof v === "string" || typeof v === "number") return String(v);
  if (typeof v === "object" && "#text" in (v as Record<string, unknown>)) return String((v as Record<string, unknown>)["#text"]);
  return "";
}

function stripHtml(s: string) {
  return s.replace(/<[^>]+>/g, " ").replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/&#8217;/g, "’").replace(/&#8216;/g, "‘").replace(/&#8220;|&#8221;/g, '"').replace(/&#\d+;/g, "").replace(/\s+/g, " ").trim();
}

function firstImg(html: string): string | null {
  const m = /<img[^>]+src=["']([^"']+)["']/i.exec(html);
  return m?.[1] ?? null;
}

function pickImage(item: Record<string, unknown>, html: string): string | null {
  const cands = [item["media:content"], item["media:thumbnail"], item["enclosure"]];
  for (const c of cands) {
    const arr = Array.isArray(c) ? c : c ? [c] : [];
    for (const x of arr) {
      const u = (x as Record<string, unknown>)?.["@_url"];
      if (typeof u === "string" && /^https?:/.test(u)) return u;
    }
  }
  return firstImg(html);
}

export function parseFeed(xml: string, stripSuffix?: string): FeedItem[] {
  const doc = parser.parse(xml);
  const raw = doc?.rss?.channel?.item ?? [];
  const items: Record<string, unknown>[] = Array.isArray(raw) ? raw : [raw];
  const out: FeedItem[] = [];
  for (const it of items) {
    const url = text(it["link"]).trim();
    let title = stripHtml(text(it["title"]));
    if (!url || !title) continue;
    if (stripSuffix && title.endsWith(` - ${stripSuffix}`)) title = title.slice(0, -(stripSuffix.length + 3));
    const html = text(it["content:encoded"]) || text(it["description"]);
    const summary = stripHtml(text(it["description"])).slice(0, 400) || null;
    const d = new Date(text(it["pubDate"]) || text(it["dc:date"]));
    out.push({
      url,
      title,
      summary: summary && summary !== title ? summary : null,
      image_url: pickImage(it, html),
      author: stripHtml(text(it["dc:creator"])) || null,
      published_at: isNaN(d.getTime()) ? new Date().toISOString() : d.toISOString(),
    });
  }
  return out;
}
