import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { createElement } from "react";
import { renderToString } from "react-dom/server";
import { createServer } from "vite";
import { routeRateSlug, uniqueRouteRates } from "../src/route-rates.ts";

const artifactDir = path.resolve(import.meta.dirname, "..");
const canonicalOrigin = "https://kingno1.com";
const publicDir = path.join(artifactDir, "dist", "public");
const sitemapPath = path.join(artifactDir, "public", "sitemap.xml");
const sitemap = await readFile(sitemapPath, "utf8");
const paths = [...sitemap.matchAll(/<loc>https:\/\/kingno1\.com([^<]*)<\/loc>/g)]
  .map(([, pathname]) => pathname || "/");
const getRouteForPath = (pathname) =>
  uniqueRouteRates.find((route) => `/${routeRateSlug(route)}` === pathname);
const displayPlace = (name) => name.replace(/\b[a-z]/g, (letter) => letter.toUpperCase());

const escapeHtml = (value) =>
  value.replaceAll("&", "&amp;").replaceAll('"', "&quot;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
const humanize = (value) =>
  value
    .split("/")
    .filter(Boolean)
    .at(-1)
    ?.replaceAll("-", " ")
    .replace(/\b[a-z]/g, (letter) => letter.toUpperCase()) ?? "Home";
const pageTitle = (pathname) => {
  if (pathname === "/") return "Hirasar Airport Taxi Service Across Gujarat | KINGNO1.COM";
  const route = getRouteForPath(pathname);
  if (route) return `${displayPlace(route.source)} to ${displayPlace(route.destination)} Taxi Fare & Booking | KINGNO1.COM`;
  if (pathname.startsWith("/rates/")) return `${humanize(pathname)} Taxi Rate | KINGNO1.COM`;
  return `${humanize(pathname)} | KINGNO1.COM`;
};
const updateMetadata = (html, pathname) => {
  const title = pageTitle(pathname);
  const canonicalUrl = `${canonicalOrigin}${pathname}`;
  const route = getRouteForPath(pathname);
  const description = route
    ? `Plan the ${route.kilometres} km ${displayPlace(route.source)} to ${displayPlace(route.destination)} taxi route. Review vehicle options and send a pre-booked enquiry to KINGNO1.COM.`
    : pathname.startsWith("/rates/")
      ? `Review the ${humanize(pathname)} starting rate and vehicle details, then send KINGNO1.COM your Gujarat taxi enquiry.`
      : `Plan ${humanize(pathname)} with KINGNO1.COM. Review service, vehicle and booking information, then send your trip details for review.`;
  return html
    .replace(/<title>[^<]*<\/title>/, `<title>${escapeHtml(title)}</title>`)
    .replace(/(<meta name="description" content=")[^"]*(")/, `$1${escapeHtml(description)}$2`)
    .replace(/(<meta property="og:title" content=")[^"]*(")/, `$1${escapeHtml(title)}$2`)
    .replace(/(<meta property="og:description" content=")[^"]*(")/, `$1${escapeHtml(description)}$2`)
    .replace(
      /<meta property="og:url" content="[^"]*"\s*\/?>/,
      `<meta property="og:url" content="${escapeHtml(canonicalUrl)}" />`,
    )
    .replace(/(<meta name="twitter:title" content=")[^"]*(")/, `$1${escapeHtml(title)}$2`)
    .replace(/(<meta name="twitter:description" content=")[^"]*(")/, `$1${escapeHtml(description)}$2`)
    .replace(
      /<link rel="canonical" href="[^"]*"\s*\/?>/,
      `<link rel="canonical" href="${escapeHtml(canonicalUrl)}" />`,
    );
};

if (paths.length === 0) {
  throw new Error("Cannot prerender pages because the sitemap contains no URLs.");
}
if (new Set(paths).size !== paths.length) {
  throw new Error("Cannot prerender pages because the sitemap contains duplicate paths.");
}

if (!process.env.PORT) process.env.PORT = "21974";
if (!process.env.BASE_PATH) process.env.BASE_PATH = "/";

const vite = await createServer({
  configFile: path.join(artifactDir, "vite.config.ts"),
  appType: "custom",
  server: { middlewareMode: true },
});

try {
  const { default: App } = await vite.ssrLoadModule("/src/App.tsx");
  const template = await readFile(path.join(publicDir, "index.html"), "utf8");
  const rootPattern = /<div id="root"><\/div>/;
  if (!rootPattern.test(template)) {
    throw new Error("Vite HTML template is missing the React root element.");
  }

  Object.defineProperty(globalThis, "window", {
    configurable: true,
    value: { location: { search: "", hash: "" }, scrollTo() {} },
  });

  for (const pathname of paths) {
    const routePath = pathname.startsWith("/") ? pathname : `/${pathname}`;
    const html = renderToString(createElement(App, { ssrPath: routePath }));
    const pageHtml = updateMetadata(
      template.replace(rootPattern, `<div id="root">${html}</div>`),
      routePath,
    );
    const canonicalUrl = `${canonicalOrigin}${routePath}`;
    if (
      !/<meta name="robots" content="index,\s*follow"\s*\/?>/.test(pageHtml) ||
      !pageHtml.includes(`<link rel="canonical" href="${escapeHtml(canonicalUrl)}" />`) ||
      !pageHtml.includes(`<meta property="og:url" content="${escapeHtml(canonicalUrl)}" />`)
    ) {
      throw new Error(`Page is missing indexability or canonical metadata: ${routePath}`);
    }
    const outputPath = path.join(
      publicDir,
      routePath.replace(/^\/+|\/+$/g, ""),
      "index.html",
    );
    if (routePath === "/") {
      await writeFile(path.join(publicDir, "index.html"), pageHtml);
    } else {
      await mkdir(path.dirname(outputPath), { recursive: true });
      await writeFile(outputPath, pageHtml);
    }
  }

  const adminPath = "/admin";
  const adminHtml = renderToString(createElement(App, { ssrPath: adminPath }));
  const adminPageHtml = updateMetadata(
    template.replace(rootPattern, `<div id="root">${adminHtml}</div>`),
    adminPath,
  )
    .replace(/<meta name="robots" content="index,\s*follow"\s*\/?>/, '<meta name="robots" content="noindex, nofollow" />')
    .replace(/<title>[^<]*<\/title>/, "<title>Private Route Desk | KINGNO1.COM</title>")
    .replace(
      /(<meta name="description" content=")[^"]*(")/,
      '$1Private sign-in for the KINGNO1 route and fare dashboard.$2',
    )
    .replace(
      /(<meta property="og:title" content=")[^"]*(")/,
      "$1Private Route Desk | KINGNO1.COM$2",
    )
    .replace(
      /(<meta property="og:description" content=")[^"]*(")/,
      "$1Private sign-in for the KINGNO1 route and fare dashboard.$2",
    )
    .replace(
      /(<meta name="twitter:title" content=")[^"]*(")/,
      "$1Private Route Desk | KINGNO1.COM$2",
    )
    .replace(
      /(<meta name="twitter:description" content=")[^"]*(")/,
      "$1Private sign-in for the KINGNO1 route and fare dashboard.$2",
    );
  const adminOutputPath = path.join(publicDir, "admin", "index.html");
  await mkdir(path.dirname(adminOutputPath), { recursive: true });
  await writeFile(adminOutputPath, adminPageHtml);

  console.log(`Pre-rendered ${paths.length} sitemap pages.`);
  console.log("Pre-rendered the private admin page outside the sitemap.");
} finally {
  delete globalThis.window;
  await vite.close();
}
