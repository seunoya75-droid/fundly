// Post-build SEO generator: creates 51 state 529 tax pages, a 50-state directory hub,
// 4 high-intent retirement landing pages, and an updated dist/sitemap.xml.
// Runs automatically as part of `npm run build` with zero external dependencies.
import fs from "node:fs";
import path from "node:path";
import { STATE_TAX, BIG, stateSlug } from "../src/stateTax.js";
import { RETIREMENT_SEO_PAGES } from "../src/seoRoutes.js";
import { STATE_TAX_DATA_YEAR, RETIREMENT_DATA_YEAR } from "../src/dataFreshness.js";

const DIST = path.resolve("dist");
const SITE = "https://fundlysavings.com";
const baseHtml = fs.readFileSync(path.join(DIST, "index.html"), "utf8");
const today = new Date().toISOString().slice(0, 10);

const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const money = (n) => "$" + Math.round(n).toLocaleString("en-US");
const pctStr = (r) => `${+(r * 100).toFixed(2)}%`;

function writeFile(relPath, content) {
  const full = path.join(DIST, relPath);
  fs.mkdirSync(path.dirname(full), { recursive: true });
  fs.writeFileSync(full, content, "utf8");
}

function renderAppPage({ urlPath, title, description, h1, lead, bullets, faq }) {
  const canonical = `${SITE}${urlPath}`;
  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebApplication",
        name: "Fundly",
        url: canonical,
        applicationCategory: "FinanceApplication",
        operatingSystem: "Any",
        offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
        description,
      },
      ...(faq?.length ? [{
        "@type": "FAQPage",
        mainEntity: faq.map(([q, a]) => ({
          "@type": "Question",
          name: q,
          acceptedAnswer: { "@type": "Answer", text: a },
        })),
      }] : []),
    ],
  };

  // Semantic fallback inside <div id="root"> for search crawlers before React mounts.
  const fallback = `<main style="max-width:780px;margin:48px auto;padding:0 24px;font-family:system-ui,-apple-system,sans-serif;color:#9AA3B3;line-height:1.6">
      <p style="font-size:12px;letter-spacing:.12em;text-transform:uppercase;color:#E5B567;font-weight:600">◆ FUNDLY</p>
      <h1 style="color:#F4F1EA;font-size:32px;line-height:1.15;margin:8px 0 14px">${esc(h1)}</h1>
      <p style="font-size:16px;margin:0 0 18px">${esc(lead)}</p>
      ${bullets?.length ? `<ul style="margin:0 0 22px;padding-left:20px">${bullets.map((b) => `<li style="margin:6px 0">${esc(b)}</li>`).join("")}</ul>` : ""}
      ${faq?.length ? `<section>${faq.map(([q, a]) => `<h2 style="color:#F4F1EA;font-size:18px;margin:18px 0 6px">${esc(q)}</h2><p style="margin:0 0 10px">${esc(a)}</p>`).join("")}</section>` : ""}
      <p style="margin-top:20px;font-size:12.5px;color:#8B94A5">Fundly produces hypothetical estimates for educational use only. Nothing here is financial, investment, tax, or legal advice, and using the site does not create an advisory or fiduciary relationship. Tax rules, caps, and rates change over time, and results are provided “as is” with no guarantee of accuracy, so check your numbers with a qualified professional.</p>
      <p style="margin-top:16px;font-size:13px"><a href="/#college" style="color:#E5B567">Open College Calculator</a> · <a href="/#retirement" style="color:#E5B567">Open Retirement Calculator</a> · <a href="/529-tax-deduction/" style="color:#E5B567">All 50 states’ 529 tax rules</a> · <a href="/legal/" style="color:#E5B567">Terms &amp; Privacy</a></p>
    </main>`;

  let html = baseHtml;
  html = html.replace(/<title>[\s\S]*?<\/title>/, () => `<title>${esc(title)}</title>`);
  html = html.replace(/<meta\s+name="description"[\s\S]*?\/>/, () => `<meta name="description" content="${esc(description)}" />`);
  html = html.replace(/<meta\s+property="og:title"[\s\S]*?\/>/, () => `<meta property="og:title" content="${esc(title)}" />`);
  html = html.replace(/<meta\s+property="og:description"[\s\S]*?\/>/, () => `<meta property="og:description" content="${esc(description)}" />`);
  html = html.replace(/<meta\s+property="og:url"[\s\S]*?\/>/, () => `<meta property="og:url" content="${esc(canonical)}" />`);
  html = html.replace(/<meta\s+name="twitter:title"[\s\S]*?\/>/, () => `<meta name="twitter:title" content="${esc(title)}" />`);
  html = html.replace(/<meta\s+name="twitter:description"[\s\S]*?\/>/, () => `<meta name="twitter:description" content="${esc(description)}" />`);
  html = html.replace(/<link\s+rel="canonical"[\s\S]*?\/>/, () => `<link rel="canonical" href="${esc(canonical)}" />`);
  html = html.replace("</head>", () => `    <script type="application/ld+json">${JSON.stringify(jsonLd).replace(/</g, "\\u003c")}</script>\n  </head>`);
  html = html.replace('<div id="root"></div>', () => `<div id="root">${fallback}</div>`);
  return html;
}

function stateCopy(code, info) {
  const name = info.name;
  const scope = info.perReturn ? "per tax return" : "per child";
  const planRule = info.parity
    ? `${name} has tax parity: contributions to any state’s 529 plan qualify.`
    : `Contributions generally must go to ${name}’s in-state 529 plan to qualify.`;

  if (info.type === "none") {
    const why = info.note || "no state 529 deduction";
    return {
      title: `${name} 529 Plan Calculator (${STATE_TAX_DATA_YEAR}): Tax Rules & Growth | Fundly`,
      h1: `${name} 529 Plan & College Savings Calculator`,
      description: `Model your ${name} 529 college savings plan to age 18. ${name} has ${why}, but earnings still grow federal-tax-free for qualified education expenses. Free and private, with no signup.`,
      lead: `${name} doesn’t offer a state income-tax deduction for 529 contributions (${why}), so you’re free to pick any state’s low-fee 529 plan and still get federal tax-free compounding.`,
      capShort: "None",
      benefitType: "No state deduction",
      planShort: "Any state’s plan",
      bullets: [
        `State tax benefit: None (${why}).`,
        "Federal tax benefit: Earnings grow tax-free and qualified withdrawals are federal-tax-free.",
        "Compare up to 4 children side by side in future or today’s dollars, all in your browser.",
      ],
      faq: [
        [`Does ${name} offer a 529 plan tax deduction in ${STATE_TAX_DATA_YEAR}?`, `No. ${name} offers no state income-tax deduction or credit for 529 contributions (${why}). Your 529 earnings still grow federal-tax-free, and withdrawals for qualified education costs are free of federal tax.`],
        [`Can ${name} residents open a 529 plan in another state?`, `Yes. Because ${name} has no in-state tax deduction requirement, residents can open any state’s 529 plan (such as a low-cost index plan) without giving up a state tax break.`],
      ],
    };
  }

  const agiTag = info.note && /agi|gross income|income-dependent/i.test(info.note) ? " · income limits" : "";

  if (info.type === "credit") {
    const capRange = info.maxS === info.maxJ
      ? `${money(info.maxJ)}/yr`
      : `${money(info.maxS)}/yr single or ${money(info.maxJ)}/yr married filing jointly`;
    const capTxt = `up to ${capRange}`;
    const perTxt = info.perReturn === false ? "per child" : "per return";
    return {
      title: `${name} 529 Tax Credit Calculator (${STATE_TAX_DATA_YEAR}): ${money(info.maxJ)}/yr Credit | Fundly`,
      h1: `${name} 529 Tax Credit Calculator (${STATE_TAX_DATA_YEAR})`,
      description: `Calculate your ${name} 529 state tax credit (${pctStr(info.pct)} of contributions, ${capTxt} ${perTxt}) and project college fund growth to age 18. Free and private, with no signup.`,
      lead: `${name} gives a ${pctStr(info.pct)} state income-tax credit on 529 contributions, ${capTxt} ${perTxt}${info.note ? ` (${info.note})` : ""}.`,
      capShort: `${info.maxS === info.maxJ ? `${money(info.maxJ)}/yr` : `${money(info.maxS)} / ${money(info.maxJ)}`} credit (${perTxt})${agiTag}`,
      benefitType: `${pctStr(info.pct)} tax credit`,
      planShort: info.parity ? "Any state’s plan" : "In-state plan",
      bullets: [
        `Tax credit rate: ${pctStr(info.pct)} of annual 529 contributions.`,
        `Annual credit cap: ${capTxt} (${perTxt}).`,
        ...(info.note ? [`Additional rule: ${info.note}.`] : []),
        planRule,
      ],
      faq: [
        [`How much is the ${name} 529 tax credit in ${STATE_TAX_DATA_YEAR}?`, `${name} gives a ${pctStr(info.pct)} state income-tax credit on 529 contributions, ${capTxt} (${perTxt}).${info.note ? ` ${info.note.charAt(0).toUpperCase() + info.note.slice(1)}.` : ""}`],
        [`Do I have to use ${name}’s in-state 529 plan for the tax credit?`, planRule],
      ],
    };
  }

  // Deduction state
  const uncapped = info.capS >= BIG;
  const scopeShort = info.perReturn ? "per return" : "per child";
  const capTxt = uncapped
    ? "no annual dollar cap"
    : info.capS === info.capJ
      ? `up to ${money(info.capJ)}/yr ${scope}`
      : `up to ${money(info.capS)}/yr single or ${money(info.capJ)}/yr married filing jointly (${scope})`;
  const maxEstJ = uncapped ? null : Math.round(info.capJ * info.rate);

  return {
    title: `${name} 529 Tax Deduction Calculator (${STATE_TAX_DATA_YEAR}): Cap & Savings | Fundly`,
    h1: `${name} 529 Tax Deduction Calculator (${STATE_TAX_DATA_YEAR})`,
    description: `Estimate your ${name} 529 state tax deduction (${uncapped ? "no annual cap" : info.capS === info.capJ ? `up to ${money(info.capJ)}/yr` : `${money(info.capS)} single / ${money(info.capJ)} married`}, ${scope}) and project 529 growth to age 18. Free and private, with no signup.`,
    lead: uncapped
      ? `${name} lets residents deduct 529 contributions from state taxable income, with no annual dollar cap. Using a sample ${pctStr(info.rate)} state tax rate, every $1,000 contributed saves roughly ${money(1000 * info.rate)} in state tax.`
      : `${name} lets residents deduct 529 contributions from state taxable income, with ${capTxt}. Using a sample ${pctStr(info.rate)} state tax rate, maxing the married cap saves roughly ${money(maxEstJ)}/yr${info.perReturn ? "" : " per child"}.`,
    capShort: uncapped
      ? `No annual cap${agiTag}`
      : `${info.capS === info.capJ ? `${money(info.capJ)}/yr` : `${money(info.capS)} / ${money(info.capJ)}`} (${scopeShort})${agiTag}`,
    benefitType: "Tax deduction",
    planShort: info.parity ? "Any state’s plan" : "In-state plan",
    bullets: [
      `Annual deduction limit: ${capTxt}.`,
      `Default state marginal rate: ${pctStr(info.rate)} (editable in the calculator to match your bracket).`,
      planRule,
      ...(info.note ? [`Additional rule: ${info.note}.`] : []),
    ],
    faq: [
      [`What is the ${name} 529 tax deduction limit in ${STATE_TAX_DATA_YEAR}?`, `${uncapped ? `${name} allows a state income-tax deduction with no annual dollar cap.` : `${name} allows a state income-tax deduction of ${capTxt}.`}${info.note ? ` ${info.note.charAt(0).toUpperCase() + info.note.slice(1)}.` : ""}`],
      [`Does ${name} require using the in-state 529 plan?`, planRule],
      [`How much tax can I save with a ${name} 529 plan?`, `Multiply your eligible annual contribution${uncapped ? "" : ` (up to ${name}’s cap)`} by your ${name} marginal state income-tax rate (default estimate ${pctStr(info.rate)}). Use the Fundly calculator above to adjust your bracket and see lifetime tax savings.`],
    ],
  };
}

// 1. Build 51 state 529 pages
const statesSorted = Object.entries(STATE_TAX).sort((a, b) => a[1].name.localeCompare(b[1].name));
const sitemapUrls = [
  { loc: `${SITE}/`, priority: "1.0" },
  { loc: `${SITE}/529-tax-deduction/`, priority: "0.9" },
];

const directoryRows = [];
for (const [code, info] of statesSorted) {
  const slug = stateSlug(info.name);
  const urlPath = `/529-tax-deduction/${slug}/`;
  const copy = stateCopy(code, info);
  writeFile(`529-tax-deduction/${slug}/index.html`, renderAppPage({ urlPath, ...copy }));
  sitemapUrls.push({ loc: `${SITE}${urlPath}`, priority: "0.8" });
  directoryRows.push({ code, name: info.name, slug, urlPath, ...copy, perReturn: info.perReturn, type: info.type });
}

// 2. Build 50-state + DC 529 tax directory hub (/529-tax-deduction/index.html)
const hubHtml = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>529 Tax Deduction &amp; Credit by State (2026 Guide &amp; Calculators) | Fundly</title>
  <meta name="description" content="Compare 2026 state 529 tax deductions, tax credits, annual caps, and tax-parity rules across all 50 states and DC. Click any state to open the free, private calculator." />
  <link rel="canonical" href="${SITE}/529-tax-deduction/" />
  <link rel="icon" type="image/svg+xml" href="/icon.svg" />
  <meta property="og:title" content="529 Tax Deduction &amp; Credit by State (2026) | Fundly" />
  <meta property="og:description" content="Compare 2026 state 529 tax deductions, tax credits, and annual limits across all 50 states and DC." />
  <meta property="og:url" content="${SITE}/529-tax-deduction/" />
  <meta property="og:image" content="${SITE}/og.png" />
  <script src="/theme.js"></script>
  <style>
    :root { --bg:#F6F4EF; --panel:#FFFFFF; --edge:#E7E2D7; --ink:#1C1E24; --sub:#5F6672; --gold:#895F12; --jade:#127159; }
    :root[data-theme="dark"] { --bg:#0E1116; --panel:#161B22; --edge:#222A35; --ink:#F4F1EA; --sub:#9AA3B3; --gold:#E5B567; --jade:#4FC2A3; }
    @media (prefers-color-scheme: dark) { :root:not([data-theme="light"]) { --bg:#0E1116; --panel:#161B22; --edge:#222A35; --ink:#F4F1EA; --sub:#9AA3B3; --gold:#E5B567; --jade:#4FC2A3; } }
    * { box-sizing: border-box; }
    body { margin:0; background:var(--bg); color:var(--ink); font-family:system-ui,-apple-system,Segoe UI,sans-serif; line-height:1.5; }
    /* Header and footer share the app's 1178px chrome edges; only the reading column is narrower. */
    .wrap { max-width:1218px; margin:0 auto; padding:28px 20px 64px; }
    main { max-width:980px; }
    .top { display:flex; align-items:center; justify-content:space-between; gap:16px; margin-bottom:28px; flex-wrap:wrap; }
    .brand { color:var(--gold); font-family:ui-monospace,SFMono-Regular,Menlo,monospace; font-weight:700; font-size:13px; text-decoration:none; letter-spacing:.06em; }
    .nav { display:flex; flex-wrap:wrap; gap:10px 18px; }
    .nav a { color:var(--sub); text-decoration:none; font-size:13.5px; }
    .nav a:hover { color:var(--ink); }
    h1 { font-family:Georgia,serif; font-size:clamp(28px,4.5vw,42px); line-height:1.1; margin:0 0 12px; letter-spacing:-.02em; }
    .lead { color:var(--sub); font-size:15.5px; max-width:660px; margin:0 0 24px; }
    .card { background:var(--panel); border:1px solid var(--edge); border-radius:14px; overflow-x:auto; }
    table { width:100%; border-collapse:collapse; font-size:14px; }
    th { text-align:left; font-size:12.5px; font-weight:600; color:var(--sub); padding:12px 16px; border-bottom:1px solid var(--edge); }
    td { padding:12px 16px; border-bottom:1px solid var(--edge); }
    tr:last-child td { border-bottom:none; }
    td a { color:var(--ink); font-weight:600; text-decoration:none; }
    td a:hover { color:var(--gold); text-decoration:underline; }
    .badge { display:inline-block; font-size:12px; padding:2px 8px; border-radius:999px; border:1px solid var(--edge); color:var(--sub); white-space:nowrap; }
    .badge.ok { color:var(--jade); border-color:currentColor; }
    .mono { font-family:ui-monospace,SFMono-Regular,Menlo,monospace; font-size:13px; }
    .foot { margin-top:28px; font-size:12.5px; color:var(--sub); text-align:center; }
    .foot a { color:var(--gold); text-decoration:underline; text-underline-offset:2px; }
    @media (hover: hover) and (pointer: fine) { .foot a { display:inline-flex; align-items:center; min-height:26px; } }
    @media (pointer: coarse) { .brand, .nav a, td a, .foot a { display:inline-flex; align-items:center; min-height:44px; } td { padding-top:4px; padding-bottom:4px; } }
    @media (max-width:640px) { .hide-sm { display:none; } td, th { padding:10px 12px; } }
  </style>
</head>
<body>
  <div class="wrap">
    <header class="top">
      <a class="brand" href="/">◆ FUNDLY</a>
      <nav class="nav" aria-label="Primary">
        <a href="/#college">College calculator</a>
        <a href="/#retirement">Retirement calculator</a>
      </nav>
    </header>
    <main>
    <h1>529 Tax Deductions &amp; Credits by State (${STATE_TAX_DATA_YEAR})</h1>
    <p class="lead">Pick your state to open Fundly’s free, private 529 calculator pre-loaded with your state’s ${STATE_TAX_DATA_YEAR} deduction or credit rules. It runs in your browser with no login and no ads.</p>
    <div class="card">
      <table>
        <thead>
          <tr><th>State</th><th>${STATE_TAX_DATA_YEAR} benefit</th><th>Single / married cap &amp; scope</th><th class="hide-sm">Plan rule</th></tr>
        </thead>
        <tbody>
          ${directoryRows.map((r) => `<tr>
            <td><a href="${esc(r.urlPath)}">${esc(r.name)}</a></td>
            <td><span class="badge ${r.type === "none" ? "" : "ok"}">${esc(r.benefitType)}</span></td>
            <td class="mono">${esc(r.capShort)}</td>
            <td class="hide-sm" style="color:var(--sub)">${esc(r.planShort)}</td>
          </tr>`).join("\n          ")}
        </tbody>
      </table>
    </div>
    </main>
    <footer class="foot">
      <p style="margin:0 0 8px">State 529 rules as of ${STATE_TAX_DATA_YEAR} (Tax Foundation &amp; savingforcollege.com). Calculations run in your browser, and visits are counted with cookieless Cloudflare Web Analytics. <a href="/#college">Open College Calculator →</a> · <a href="/#retirement">Open Retirement Calculator →</a> · <a href="/legal/">Terms &amp; Privacy</a> · <a href="/licenses.txt">Licenses</a></p>
      <p style="margin:0 auto;max-width:68ch;font-size:12px;line-height:1.55">Fundly produces hypothetical estimates for educational use only. Nothing here is financial, investment, tax, or legal advice, and using the site does not create an advisory or fiduciary relationship. Tax laws, caps, and rates change over time, and all results are provided “as is” with no guarantee of accuracy, so check your numbers with a qualified professional before making financial decisions.</p>
    </footer>
  </div>
</body>
</html>
`;
writeFile("529-tax-deduction/index.html", hubHtml);

// 3. Build 4 niche high-intent Retirement SEO pages
for (const page of RETIREMENT_SEO_PAGES) {
  const urlPath = `/${page.slug}/`;
  writeFile(`${page.slug}/index.html`, renderAppPage({
    urlPath,
    title: page.title,
    description: page.description,
    h1: page.h1,
    lead: page.summary,
    bullets: [
      `Uses ${RETIREMENT_DATA_YEAR} IRS tax brackets, Social Security PIA & claiming rules, Medicare IRMAA, and RMD tables.`,
      "Tests your plan across 500 simulated markets, all locally in your browser with no account required.",
      "Share via link (stored in the URL, never on a server) or export a 1-page PDF or CSV.",
    ],
    faq: page.faq,
  }));
  sitemapUrls.push({ loc: `${SITE}${urlPath}`, priority: "0.85" });
}

// 4. Build cookieless share & activation landing entrypoints — noindex, nofollow, no-referrer, not in sitemap.
// Cloudflare Web Analytics records the pathname while the #p=/#r= plan hash stays strictly client-side.
for (const [rel, shareTitle, shareDesc] of [
  ["s/index.html", "Shared Plan | Fundly: College & Retirement Savings Planner", "Open a shared Fundly savings plan locally in your browser."],
  ["s/plan/index.html", "Shared Plan | Fundly: College & Retirement Savings Planner", "Open a shared Fundly savings plan locally in your browser."],
  ["s/anon/index.html", "Anonymized Shared Plan | Fundly: College & Retirement Savings Planner", "Open an anonymized shared Fundly savings plan locally in your browser. Personal names were removed."],
  ["s/template/index.html", "Shared Template | Fundly: College & Retirement Savings Planner", "Open a shared Fundly savings template locally in your browser. Personal balances and names were removed."],
  ["s/qr/index.html", "Shared Plan (QR) | Fundly: College & Retirement Savings Planner", "Open a printed Fundly savings plan locally in your browser."],
  ["start/from-share/index.html", "Start Your Plan | Fundly: College & Retirement Savings Planner", "Start your own college or retirement savings plan locally in your browser."],
]) {
  let sHtml = baseHtml;
  sHtml = sHtml.replace(/<title>[\s\S]*?<\/title>/, () => `<title>${esc(shareTitle)}</title>`);
  sHtml = sHtml.replace(/<meta\s+name="description"[\s\S]*?\/>/, () => `<meta name="description" content="${esc(shareDesc)}" />`);
  sHtml = sHtml.replace(/<meta\s+property="og:title"[\s\S]*?\/>/, () => `<meta property="og:title" content="${esc(shareTitle)}" />`);
  sHtml = sHtml.replace(/<meta\s+property="og:description"[\s\S]*?\/>/, () => `<meta property="og:description" content="${esc(shareDesc)}" />`);
  sHtml = sHtml.replace(/<meta\s+name="twitter:title"[\s\S]*?\/>/, () => `<meta name="twitter:title" content="${esc(shareTitle)}" />`);
  sHtml = sHtml.replace(/<meta\s+name="twitter:description"[\s\S]*?\/>/, () => `<meta name="twitter:description" content="${esc(shareDesc)}" />`);
  sHtml = sHtml.replace("</head>", () => `    <meta name="robots" content="noindex, nofollow" />\n    <meta name="referrer" content="no-referrer" />\n  </head>`);
  writeFile(rel, sHtml);
}

// 5. Write complete sitemap.xml into dist/
sitemapUrls.push({ loc: `${SITE}/legal/`, priority: "0.3" });
const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${sitemapUrls.map((u) => `  <url><loc>${esc(u.loc)}</loc><lastmod>${today}</lastmod><changefreq>monthly</changefreq><priority>${u.priority}</priority></url>`).join("\n")}
</urlset>
`;
writeFile("sitemap.xml", sitemap);

console.log(`Generated SEO pages: ${statesSorted.length} states + 1 hub + ${RETIREMENT_SEO_PAGES.length} retirement guides (${sitemapUrls.length} URLs in sitemap.xml).`);
