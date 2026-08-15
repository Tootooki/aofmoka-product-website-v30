import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFile, readdir } from "node:fs/promises";
import test from "node:test";

const root = new URL("../", import.meta.url);

async function render() {
  const workerUrl = new URL("../dist/server/index.js", import.meta.url);
  workerUrl.searchParams.set("test", `${process.pid}-${Date.now()}`);
  const { default: worker } = await import(workerUrl.href);
  return worker.fetch(
    new Request("http://localhost/", { headers: { accept: "text/html" } }),
    { ASSETS: { fetch: async () => new Response("Not found", { status: 404 }) } },
    { waitUntil() {}, passThroughOnException() {} },
  );
}

test("renders the AOFMOKA storefront shell", async () => {
  const response = await render();
  assert.equal(response.status, 200);
  const html = await response.text();
  assert.match(html, /<title>AOFMOKA — Wear the Impossible<\/title>/i);
  assert.equal((html.match(/<section\b/g) ?? []).length, 1);
  assert.equal((html.match(/class="product-card"/g) ?? []).length, 20);
  assert.doesNotMatch(html, /IMAGINE THE ART OF FUTURE|<footer\b|ALL RIGHTS RESERVED/i);
  assert.doesNotMatch(html, /AOFAGENCY|react-loading-skeleton|codex-preview/i);
});

test("maps twenty products and three popup sizes to sixty exact tracked child ASINs", async () => {
  const [catalog, page] = await Promise.all([
    readFile(new URL("app/products.ts", root), "utf8"),
    readFile(new URL("app/page.tsx", root), "utf8"),
  ]);
  const images = (await readdir(new URL("public/products/", root))).filter((name) => name.endsWith(".jpg"));
  const asins = [...catalog.matchAll(/"(B[A-Z0-9]{9})"/g)].map((match) => match[1]);
  const slugs = [...catalog.matchAll(/slug: "([a-z0-9-]+)"/g)].map((match) => match[1]);
  const names = [...catalog.matchAll(/name: "([^"]+)"/g)].map((match) => match[1]);
  assert.equal(slugs.length, 20);
  assert.equal(asins.length, 60);
  assert.equal(new Set(asins).size, 60);
  assert.equal(images.length, 20);
  assert.equal(names.length, 20);
  assert.ok(names.every((name) => name.trim().split(/\s+/).length === 2));
  assert.match(catalog, /maas_adg_BB79A945F56B216408CF5CDD520DC489_afap_abs/);
  assert.match(catalog, /\/dp\/\$\{asin\}\?th=1&psc=1&\$\{attribution\}/);
  assert.match(catalog, /\["MEDIUM", "LARGE", "XLARGE"\]/);
  assert.doesNotMatch(catalog, /X-LARGE/);
  assert.match(page, /href=\{amazonLink\(popover\.product\.sizes\[size\]\)\}/);
  assert.match(page, /className="popover-prefix">available at<\/span>/);
  assert.match(page, /className="amazon-word" src="\/brand\/amazon-word-white\.svg"/);
  assert.match(page, /className="amazon-smile" src="\/brand\/amazon-smile-orange\.svg"/);
  assert.match(page, /const POPOVER_HEIGHT = 160/);
  assert.doesNotMatch(page, /target="_blank"|rel="noreferrer"/);
  assert.doesNotMatch(page, /\/product\?product=|productPageLink/);
});

test("keeps the visual system black, white, rounded, animated, and tokenized", async () => {
  const css = await readFile(new URL("app/globals.css", root), "utf8");
  assert.match(css, /--line:/);
  assert.match(css, /--black: #000000/);
  assert.match(css, /--white: #ffffff/);
  assert.match(css, /border-radius:/);
  assert.doesNotMatch(css, /box-shadow|text-shadow/i);
  assert.match(css, /\.site-header::after[\s\S]*linear-gradient/);
  assert.match(css, /\.site-header::after \{[^}]*top: calc\(100% - var\(--line\)\);[^}]*height: clamp\(40px, 3\.5vw, 60px\);[^}]*rgba\(255, 255, 255, 1\) 0%[^}]*rgba\(255, 255, 255, 1\) 12%[^}]*rgba\(255, 255, 255, 0\.48\) 69%[^}]*rgba\(255, 255, 255, 0\.055\) 93%[^}]*rgba\(255, 255, 255, 0\.012\) 98%[^}]*rgba\(255, 255, 255, 0\) 100%[^}]*opacity: 0;[^}]*transition: opacity 220ms ease-out;/);
  assert.match(css, /\.site-header-scrolled::after[\s\S]*opacity: 1/);
  assert.match(css, /@keyframes size-popover-enter/);
  assert.match(css, /@keyframes size-popover-exit/);
  assert.match(css, /\.size-popover-open \{[^}]*animation: size-popover-enter 220ms/);
  assert.match(css, /\.size-popover-closing \{[^}]*pointer-events: none;[^}]*animation: size-popover-exit 180ms/);
  const hexColors = [...css.matchAll(/#[0-9a-fA-F]{6}/g)].map((match) => match[0].toLowerCase());
  assert.deepEqual([...new Set(hexColors)].sort(), ["#000000", "#ffffff"]);
  assert.match(css, /@font-face[\s\S]*font-family: "AOFMOKA Font 4"/);
  assert.match(css, /url\("\/fonts\/aofmoka-font4-web\.woff2\?v=6"\) format\("woff2"\)/);
  assert.doesNotMatch(css, /AOFMOKA Heavy|aofmoka-heavy/);
  assert.doesNotMatch(css, /Arial Rounded|Arial Black/);
  assert.match(css, /\.product-meta h2 \{[\s\S]*white-space: nowrap;/);
  assert.doesNotMatch(css, /\.product-meta h2 \{[^}]*letter-spacing:/);
  assert.match(css, /--type-size: clamp\(11px, 0\.92vw, 15px\)/);
  assert.match(css, /\* \{[^}]*font-family: "AOFMOKA Font 4";[^}]*font-size: var\(--type-size\);/);
  assert.match(css, /\.header-logo img \{[^}]*height: var\(--type-size\);/);
  assert.match(css, /\.product-meta h2 \{[^}]*overflow: visible;[^}]*font-size: var\(--type-size\);[^}]*line-height: normal;[^}]*text-decoration: none;/);
  assert.match(css, /\.popover-sizes a \{[^}]*place-items: center;[^}]*font-size: var\(--type-size\);[^}]*line-height: normal;/);
  assert.match(css, /\.popover-label \{[^}]*display: grid;[^}]*min-height: calc\(var\(--type-size\) \* 3\.25\);[^}]*place-items: center;[^}]*color: var\(--white\);[^}]*font-family: "AOFMOKA Font 4";[^}]*white-space: nowrap;/);
  assert.match(css, /\.popover-badge-line \{[^}]*display: flex;[^}]*align-items: center;[^}]*justify-content: center;[^}]*transform: translateY\(calc\(var\(--type-size\) \* -0\.35\)\);/);
  assert.match(css, /\.amazon-word \{[^}]*max-width: none;[^}]*height: var\(--type-size\);/);
  assert.match(css, /\.amazon-smile \{[^}]*top: calc\(var\(--type-size\) \* 0\.92\);[^}]*left: 12%;[^}]*width: 76%;/);
  assert.match(css, /\.popover-sizes a:hover,[\s\S]*\.popover-sizes a:focus-visible,[\s\S]*\.popover-sizes a:active \{[^}]*outline: 0;[^}]*background: var\(--black\);[^}]*color: var\(--white\);/);
  assert.doesNotMatch(css, /\.popover-sizes a:hover,[\s\S]*outline-offset:/);
  assert.equal((css.match(/font-size:/g) ?? []).length, 3);
  assert.deepEqual(
    [...css.matchAll(/font-size:\s*([^;]+);/g)].map((match) => match[1]),
    ["var(--type-size)", "var(--type-size)", "var(--type-size)"],
  );
  assert.doesNotMatch(css, /--label-size/);
  assert.match(css, /\.product-card:hover h2,[\s\S]*text-decoration: none;/);
  assert.doesNotMatch(css, /text-decoration: underline/);
  assert.match(css, /--header-height: calc\(var\(--type-size\) \+ \(var\(--line\) \* 4\)\)/);
  assert.match(css, /body \{[^}]*white-space: nowrap;/);
  assert.match(css, /@media \(max-width: 640px\) \{[\s\S]*--type-size: clamp\(5px, calc\(2\.0202vw - 0\.97px\), 11px\);[\s\S]*grid-template-columns: repeat\(2, minmax\(0, 1fr\)\);/);
  assert.doesNotMatch(css, /\.product-meta h2 \{[^}]*flex-direction: column;|h2 span \+ span::before/);
  assert.match(css, /@media \(max-width: 640px\) \{[\s\S]*\.size-popover \{[^}]*width: min\(300px, calc\(100vw - 32px\)\);/);
  assert.doesNotMatch(css, /top: auto !important|bottom: max\(var\(--line\)|left: var\(--line\) !important|transform-origin: bottom center/);
  assert.match(css, /\.popover-sizes \{[\s\S]*grid-template-columns: repeat\(3, minmax\(0, 1fr\)\);/);
  assert.match(css, /\.size-popover \{[^}]*padding: var\(--line\);/);
  assert.match(css, /\.popover-sizes \{[^}]*gap: var\(--line\);/);
  assert.doesNotMatch(css, /\.popover-sizes a:last-child|grid-column: 1 \/ -1/);
});

test("uses the browser-safe AOFMOKA font 4 and colorful no-text logo assets", async () => {
  const [publicSourceFont, docsSourceFont, publicWebFont, docsWebFont, publicLogo, docsLogo, publicAmazonWord, docsAmazonWord, publicAmazonSmile, docsAmazonSmile, header, html] = await Promise.all([
    readFile(new URL("public/fonts/aofmoka-font4.otf", root)),
    readFile(new URL("docs/fonts/aofmoka-font4.otf", root)),
    readFile(new URL("public/fonts/aofmoka-font4-web.woff2", root)),
    readFile(new URL("docs/fonts/aofmoka-font4-web.woff2", root)),
    readFile(new URL("public/brand/aofmoka-color-symbols-no-text.png", root)),
    readFile(new URL("docs/brand/aofmoka-color-symbols-no-text.png", root)),
    readFile(new URL("public/brand/amazon-word-white.svg", root)),
    readFile(new URL("docs/brand/amazon-word-white.svg", root)),
    readFile(new URL("public/brand/amazon-smile-orange.svg", root)),
    readFile(new URL("docs/brand/amazon-smile-orange.svg", root)),
    readFile(new URL("app/LogoHeader.tsx", root), "utf8"),
    readFile(new URL("docs/index.html", root), "utf8"),
  ]);
  const digest = (data) => createHash("sha256").update(data).digest("hex");
  assert.equal(digest(publicSourceFont), "e62250598b44191d2b47c82dc31e018435ec8a4bcb55c928742d7327515d3514");
  assert.equal(digest(docsSourceFont), digest(publicSourceFont));
  assert.equal(digest(publicWebFont), "ecc3d572d118d52923bba80120df1be97ec62bdeb46d08d2560361782f1f2c08");
  assert.equal(digest(docsWebFont), digest(publicWebFont));
  assert.equal(digest(publicLogo), "c07f4016db4735b668346e6a3bd4aae939e44791974f4d084adda2df0fcca578");
  assert.equal(digest(docsLogo), digest(publicLogo));
  assert.equal(digest(docsAmazonWord), digest(publicAmazonWord));
  assert.equal(digest(docsAmazonSmile), digest(publicAmazonSmile));
  assert.match(publicAmazonWord.toString("utf8"), /fill="#ffffff"/);
  assert.match(publicAmazonSmile.toString("utf8"), /fill="#ff9900"/);
  assert.match(header, /aofmoka-color-symbols-no-text\.png/);
  assert.match(html, /aofmoka-color-symbols-no-text\.png/);
  assert.match(html, /amazon-word-white\.svg/);
  assert.match(html, /amazon-smile-orange\.svg/);
  assert.doesNotMatch(`${header}\n${html}`, /aofmoka-wordmark\.png/);
});

test("keeps the main page to the logo header and one borderless clickable T-shirt collection", async () => {
  const [page, header, html, script, styles] = await Promise.all([
    readFile(new URL("app/page.tsx", root), "utf8"),
    readFile(new URL("app/LogoHeader.tsx", root), "utf8"),
    readFile(new URL("docs/index.html", root), "utf8"),
    readFile(new URL("docs/app.js", root), "utf8"),
    readFile(new URL("docs/styles.css", root), "utf8"),
  ]);
  assert.equal((page.match(/<section\b/g) ?? []).length, 1);
  assert.equal((html.match(/<section\b/g) ?? []).length, 1);
  assert.doesNotMatch(`${page}\n${html}`, /THE AOFMOKA COLLECTION|20 DESIGNS|section-intro/);
  assert.match(page, /<button[\s\S]*className="product-card"/);
  assert.match(script, /<button class="product-card" type="button"/);
  assert.match(page, /<h2>\{product\.name\.toLowerCase\(\)\}<\/h2>/);
  assert.doesNotMatch(`${page}\n${script}`, /\.split\(" "\)|<span key=|<span>\$\{word\}<\/span>/);
  assert.doesNotMatch(`${page}\n${script}`, /product-name-link|product\.html\?product/);
  assert.doesNotMatch(`${page}\n${html}\n${script}`, /className="filters"|class="filters"|filter-active|Filter products by category|products\.filter/);
  assert.doesNotMatch(`${page}\n${html}\n${script}`, />MENU<|>LOGIN<|site-menu|menu-panel|nav-control/);
  assert.match(styles, /\.product-card \{[^}]*border: 0;[^}]*outline: 0;/);
  assert.match(header, /window\.scrollY > 0/);
  assert.match(header, /site-header-scrolled/);
  assert.match(header, /window\.scrollTo\(\{ top: 0, left: 0, behavior: "smooth" \}\)/);
  assert.match(header, /onClick=\{scrollPageToAbsoluteTop\}/);
  assert.match(header, /event\.preventDefault\(\)/);
  assert.match(script, /window\.scrollY > 0/);
  assert.match(script, /window\.scrollTo\(\{ top: 0, left: 0, behavior: "smooth" \}\)/);
  assert.match(script, /headerHomeLink\.addEventListener\("click", scrollPageToAbsoluteTop\)/);
  assert.match(script, /event\.preventDefault\(\)/);
  assert.doesNotMatch(`${page}\n${html}\n${script}`, /InteractiveHero|interactive-hero|future-scene|<footer\b|ALL RIGHTS RESERVED/i);
});

test("ships one centered mobile and click-anchored desktop animated toggle popover", async () => {
  const [page, html, script, catalog, styles, docsFiles, images] = await Promise.all([
    readFile(new URL("app/page.tsx", root), "utf8"),
    readFile(new URL("docs/index.html", root), "utf8"),
    readFile(new URL("docs/app.js", root), "utf8"),
    readFile(new URL("docs/products.js", root), "utf8"),
    readFile(new URL("docs/styles.css", root), "utf8"),
    readdir(new URL("docs/", root)),
    readdir(new URL("docs/products/", root)),
  ]);
  assert.match(html, /id="size-popover"/);
  assert.match(html, /class="popover-prefix">available at<\/span>/);
  assert.match(html, /class="amazon-word" src="\.\/brand\/amazon-word-white\.svg"/);
  assert.match(html, /class="amazon-smile" src="\.\/brand\/amazon-smile-orange\.svg"/);
  assert.doesNotMatch(`${page}\n${html}\n${script}\n${styles}`, /popover-overlay|popoverOverlay/);
  assert.equal([...catalog.matchAll(/slug: "([a-z0-9-]+)"/g)].length, 20);
  assert.equal([...catalog.matchAll(/"(B[A-Z0-9]{9})"/g)].length, 60);
  assert.equal(images.filter((name) => name.endsWith(".jpg")).length, 20);
  assert.ok(!docsFiles.includes("product.html"));
  assert.ok(!docsFiles.includes("product.js"));
  assert.match(script, /amazonLink\(product\.sizes\[size\]\)/);
  assert.doesNotMatch(script, /target="_blank"|rel="noreferrer"/);
  assert.match(script, /toggleSizePopover/);
  assert.match(script, /size-popover-open/);
  assert.match(script, /size-popover-closing/);
  assert.match(script, /activeProductIndex === productIndex/);
  assert.match(script, /pendingSelection\?\.productIndex === productIndex/);
  assert.match(script, /closeOrSwitchSizePopover\(selection\)/);
  assert.match(page, /popover\.product\.slug === product\.slug/);
  assert.match(page, /pendingPopover\.current\?\.product\.slug === product\.slug/);
  assert.match(page, /closeOrSwitchPopover\(next\)/);
  assert.match(page, /phase: "closing"/);
  assert.match(styles, /\.size-popover-open \{[^}]*animation: size-popover-enter/);
  assert.match(styles, /\.size-popover-closing \{[^}]*animation: size-popover-exit/);
  assert.match(styles, /@keyframes size-popover-enter-mobile \{[^}]*from \{[^}]*translate\(-50%, calc\(-50% \+ 10px\)\) scale\(0\.9\);[^}]*}[^}]*to \{[^}]*translate\(-50%, -50%\) scale\(1\);/);
  assert.match(styles, /@keyframes size-popover-exit-mobile \{[^}]*from \{[^}]*translate\(-50%, -50%\) scale\(1\);[^}]*}[^}]*to \{[^}]*translate\(-50%, calc\(-50% \+ 8px\)\) scale\(0\.92\);/);
  assert.match(styles, /\.popover-sizes[\s\S]*repeat\(3/);
  assert.match(styles, /@media \(max-width: 640px\) \{[\s\S]*\.size-popover \{[^}]*top: 50% !important;[^}]*left: 50% !important;[^}]*width: min\(300px, calc\(100vw - 32px\)\);[^}]*transform: translate\(-50%, -50%\);[^}]*transform-origin: center;[^}]*}[^}]*\.size-popover-open \{[^}]*animation-name: size-popover-enter-mobile;[^}]*}[^}]*\.size-popover-closing \{[^}]*animation-name: size-popover-exit-mobile;/);
  assert.match(styles, /\.size-popover \{[^}]*transform-origin: top left;/);
  assert.doesNotMatch(script, /addEventListener\("keydown"|popoverSizes\.addEventListener/);
  assert.doesNotMatch(script, /window\.addEventListener\("scroll", \(\) => \{[\s\S]*close/);
  assert.doesNotMatch(`${html}\n${script}`, /product\.html\?product|SELECT A SIZE FIRST|BACK TO COLLECTION/);
  assert.doesNotMatch(styles, /product-detail|product-page-main|box-shadow|text-shadow/i);
  assert.match(script, /product\.name\.toLowerCase\(\)/);
  assert.match(script, /<h2>\$\{product\.name\.toLowerCase\(\)\}<\/h2>/);
  assert.doesNotMatch(script, /product\.name\.toLowerCase\(\)\.split\(" "\)|<span>\$\{word\}<\/span>/);
  assert.match(script, /size\.toLowerCase\(\)/);
  assert.doesNotMatch(`${catalog}\n${script}`, /X-LARGE/);
  assert.match(catalog, /sizes: \["MEDIUM", "LARGE", "XLARGE"\]/);
});
