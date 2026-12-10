import { writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";

import { routeRateSlug, uniqueRouteRates } from "../src/route-rates.ts";
import { sitemapStaticPaths } from "../src/site-routes.ts";

const canonicalOrigin = "https://kingno1.com";
const sitemapPath = fileURLToPath(
  new URL("../public/sitemap.xml", import.meta.url),
);
const urlEntryPattern = /<url>\s*<loc>([^<]+)<\/loc>\s*<\/url>/g;
const xmlEscape = (value) =>
  value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;");

if (new Set(sitemapStaticPaths).size !== sitemapStaticPaths.length) {
  throw new Error("Static sitemap paths contain duplicates.");
}
for (const pathname of sitemapStaticPaths) {
  if (!pathname.startsWith("/") || pathname.startsWith("//")) {
    throw new Error(`Sitemap path must be a root-relative public path: ${pathname}`);
  }
}

const staticUrls = sitemapStaticPaths.map((pathname) => `${canonicalOrigin}${pathname}`);
const routeUrls = uniqueRouteRates.map(
  (route) => `${canonicalOrigin}/${routeRateSlug(route)}`,
);

if (new Set(routeUrls).size !== uniqueRouteRates.length) {
  throw new Error("Route data contains duplicate route-rate sitemap URLs.");
}

const sitemapUrls = [...staticUrls, ...routeUrls];

if (new Set(sitemapUrls).size !== sitemapUrls.length) {
  throw new Error("Sitemap contains duplicate URLs.");
}

if (routeUrls.length !== uniqueRouteRates.length) {
  throw new Error(
    `Expected one sitemap URL per unique route; found ${routeUrls.length} URLs for ${uniqueRouteRates.length} routes.`,
  );
}

const generatedSitemap = [
  '<?xml version="1.0" encoding="UTF-8"?>',
  '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
  ...sitemapUrls.map((url) => `  <url><loc>${xmlEscape(url)}</loc></url>`),
  "</urlset>",
  "",
].join("\n");

const generatedEntries = [...generatedSitemap.matchAll(urlEntryPattern)].map(
  ([, url]) => url,
);
if (
  generatedEntries.length !== sitemapUrls.length ||
  generatedEntries.some((url) => !sitemapUrls.includes(url))
) {
  throw new Error("Generated sitemap XML failed URL entry validation.");
}

await writeFile(sitemapPath, generatedSitemap);
console.log(
  `Generated sitemap with ${staticUrls.length} static URLs and ${routeUrls.length} clean route URLs.`,
);
