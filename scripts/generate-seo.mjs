// Post-build SEO generator: creates 51 state 529 tax pages, a 50-state directory hub,
// 4 high-intent retirement landing pages, and an updated dist/sitemap.xml.
// Runs automatically as part of `npm run build` with zero external dependencies.
import fs from "node:fs";
import path from "node:path";
import { STATE_TAX, BIG, stateSlug } from "../src/stateTax.js";
import { RETIREMENT_SEO_PAGES } from "../src/seoRoutes.js";
import { STATE_TAX_DATA_YEAR, RETIREMENT_DATA_YEAR, COLLEGE_DATA_YEAR } from "../src/dataFreshness.js";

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
  const fallback = `<style>:root{--f-ink:#F4F1EA;--f-sub:#9AA3B3;--f-faint:#8B94A5;--f-gold:#E5B567}@media (prefers-color-scheme: light){:root:not([data-theme="dark"]){--f-ink:#1C1E24;--f-sub:#5F6672;--f-faint:#5F6672;--f-gold:#895F12}}:root[data-theme="light"]{--f-ink:#1C1E24;--f-sub:#5F6672;--f-faint:#5F6672;--f-gold:#895F12}</style><main style="max-width:780px;margin:48px auto;padding:0 24px;font-family:system-ui,-apple-system,sans-serif;color:var(--f-sub);line-height:1.6">
      <p style="font-size:12px;letter-spacing:.12em;text-transform:uppercase;color:var(--f-gold);font-weight:600">◆ FUNDLY</p>
      <h1 style="color:var(--f-ink);font-size:32px;line-height:1.15;margin:8px 0 14px">${esc(h1)}</h1>
      <p style="font-size:16px;margin:0 0 18px">${esc(lead)}</p>
      ${bullets?.length ? `<ul style="margin:0 0 22px;padding-left:20px">${bullets.map((b) => `<li style="margin:6px 0">${esc(b)}</li>`).join("")}</ul>` : ""}
      ${faq?.length ? `<section>${faq.map(([q, a]) => `<h2 style="color:var(--f-ink);font-size:18px;margin:18px 0 6px">${esc(q)}</h2><p style="margin:0 0 10px">${esc(a)}</p>`).join("")}</section>` : ""}
      <p style="margin-top:20px;font-size:12.5px;color:var(--f-faint)">Fundly produces hypothetical estimates for educational use only. Nothing here is financial, investment, tax, or legal advice, and using the site does not create an advisory or fiduciary relationship. Tax rules, caps, and rates change over time, and results are provided “as is” with no guarantee of accuracy, so check your numbers with a qualified professional.</p>
      <p style="margin-top:16px;font-size:13px"><a href="/#college" style="color:var(--f-gold)">Open College Calculator</a> · <a href="/#retirement" style="color:var(--f-gold)">Open Retirement Calculator</a> · <a href="/529-tax-deduction/" style="color:var(--f-gold)">All 50 states’ 529 tax rules</a> · <a href="/legal/" style="color:var(--f-gold)">Terms &amp; Privacy</a></p>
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
  html = html.replace("</head>", () => `    <script src="/theme.js"></script>\n    <script type="application/ld+json">${JSON.stringify(jsonLd).replace(/</g, "\\u003c")}</script>\n  </head>`);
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
    const rateTxt = info.pctRange ?? pctStr(info.pct);
    const byIncome = info.pctRange ? " depending on income" : "";
    return {
      title: `${name} 529 Tax Credit Calculator (${STATE_TAX_DATA_YEAR}): ${money(info.maxJ)}/yr Credit | Fundly`,
      h1: `${name} 529 Tax Credit Calculator (${STATE_TAX_DATA_YEAR})`,
      description: `Calculate your ${name} 529 state tax credit (${rateTxt} of contributions${byIncome}, ${capTxt} ${perTxt}) and project college fund growth to age 18. Free and private, with no signup.`,
      lead: `${name} gives a ${rateTxt} state income-tax credit on 529 contributions${byIncome}, ${capTxt} ${perTxt}.${info.note ? ` ${info.note.charAt(0).toUpperCase() + info.note.slice(1)}.` : ""}`,
      capShort: `${info.maxS === info.maxJ ? `${money(info.maxJ)}/yr` : `${money(info.maxS)} / ${money(info.maxJ)}`} credit (${perTxt})${agiTag}`,
      benefitType: `${rateTxt} tax credit`,
      planShort: info.parity ? "Any state’s plan" : "In-state plan",
      bullets: [
        `Tax credit rate: ${rateTxt} of annual 529 contributions${byIncome}.`,
        `Annual credit cap: ${capTxt} (${perTxt}).`,
        ...(info.note ? [`Additional rule: ${info.note}.`] : []),
        planRule,
      ],
      faq: [
        [`How much is the ${name} 529 tax credit in ${STATE_TAX_DATA_YEAR}?`, `${name} gives a ${rateTxt} state income-tax credit on 529 contributions${byIncome}, ${capTxt} (${perTxt}).${info.note ? ` ${info.note.charAt(0).toUpperCase() + info.note.slice(1)}.` : ""}`],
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
  const maxEstJ = uncapped ? null : Math.round(Math.max(info.capJ * info.rate, info.altCredit?.max ?? 0));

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
  <script src="/theme.js?v=2"></script>
  <style>
    :root { --bg:#F6F4EF; --panel:#FFFFFF; --edge:#E7E2D7; --ink:#1C1E24; --sub:#5F6672; --gold:#895F12; --control:#85827A; --jade:#127159; }
    :root[data-theme="dark"] { --bg:#0E1116; --panel:#161B22; --edge:#222A35; --ink:#F4F1EA; --sub:#9AA3B3; --gold:#E5B567; --control:#5E6B7E; --jade:#4FC2A3; }
    @media (prefers-color-scheme: dark) { :root:not([data-theme="light"]) { --bg:#0E1116; --panel:#161B22; --edge:#222A35; --ink:#F4F1EA; --sub:#9AA3B3; --gold:#E5B567; --control:#5E6B7E; --jade:#4FC2A3; } }
    * { box-sizing: border-box; }
    body { margin:0; background:var(--bg); color:var(--ink); font-family:system-ui,-apple-system,Segoe UI,sans-serif; line-height:1.5; }
    /* Header and footer share the app's 1178px chrome edges; only the reading column is narrower. */
    .wrap { max-width:1218px; margin:0 auto; padding:28px 20px 64px; }
    main { max-width:980px; }
    .top { display:flex; align-items:center; justify-content:space-between; gap:16px; margin-bottom:28px; flex-wrap:wrap; }
    .brand { color:var(--gold); font-family:ui-monospace,SFMono-Regular,Menlo,monospace; font-weight:700; font-size:13px; text-decoration:none; letter-spacing:.06em; }
    .nav { display:flex; flex-wrap:wrap; align-items:center; gap:10px 18px; }
    .nav a { color:var(--sub); text-decoration:none; font-size:13.5px; }
    .nav a:hover { color:var(--ink); }
    .theme-btn { align-items:center; justify-content:center; flex-shrink:0; width:36px; height:36px; padding:0; border-radius:8px; border:1px solid var(--control); background:var(--panel); color:var(--ink); cursor:pointer; box-shadow:0 1px 2px rgba(0,0,0,.05); transition:background .15s, border-color .15s, color .15s; }
    .theme-btn:not([hidden]) { display:flex; }
    @media (hover: hover) and (pointer: fine) { .theme-btn:hover { background:var(--bg); border-color:var(--gold); color:var(--gold); } }
    @media (pointer: coarse) { .theme-btn { width:44px; height:44px; } }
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
        <button type="button" class="theme-btn" data-theme-toggle hidden></button>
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
      <p style="margin:0 0 8px">State 529 rules as of ${STATE_TAX_DATA_YEAR} (Tax Foundation &amp; savingforcollege.com). Calculations run in your browser, and visits are counted with cookieless Cloudflare Web Analytics. <a href="/#college">Open College Calculator →</a> · <a href="/#retirement">Open Retirement Calculator →</a> · <a href="/about/">About &amp; FAQ</a> · <a href="/legal/">Terms &amp; Privacy</a> · <a href="/licenses.txt">Licenses</a></p>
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

// 4.5 Build dedicated About & FAQ page (/about/index.html)
const aboutFaqs = {
  retirement: [
    [
      "How does the retirement calculator project my savings and spending?",
      `We follow your household year by year from today to your plan age, saving while you work and drawing down in retirement in the order you pick. The math uses the announced ${RETIREMENT_DATA_YEAR} contribution limits, federal tax brackets, deductions (including the 2025 to 2028 senior deduction), capital-gains thresholds, 3.8% net investment income tax, and Medicare IRMAA surcharges (based on income two years earlier and counted with healthcare), indexed for inflation except the thresholds the law leaves fixed (such as those for the net investment income tax and for taxing Social Security). You can set employer contributions as a match or an automatic percent of pay, and add the Saver’s Match estimate or annual investment fees if you want. With no state chosen, state tax uses one flat rate. Picking a state applies its 2026 brackets and standard deduction, plus its main retirement exclusions and Social Security rule, in simplified form. If you type your own rate, only the rate is used.`,
    ],
    [
      "Why does “Good vs. bad markets” differ from the main Savings curve?",
      "The main Savings curve uses one steady average return every year. Real markets don’t grow in a straight line, and a drop right around the year you retire hurts much more than one later because you’re pulling money out while balances are down. “Good vs. bad markets” and the “Chance money lasts” score test your plan across 500 simulated markets. The simulated markets treat the return you enter as the typical (median) year, so enter a slightly lower figure if yours is a long-run average. The score is from 500 runs, so it can move a few points by chance. You can also flip on the −25% crash test to see how a rough first year of retirement hits your plan.",
    ],
    [
      "How do you handle Social Security, RMDs, Rule of 55, and couples?",
      "We estimate Social Security from your current pay and covered work years, or you can type in your age-67 benefit from ssa.gov for a closer number. The model assumes a full retirement age of 67, so it is approximate if you were born before 1960 and have not claimed yet. We pool accounts by type (pre-tax, Roth, and taxable, combining joint and individual brokerage accounts for couples) for growth and withdrawals. Required minimum distributions are figured for each person on their own balance and age. Before 59½, the Rule of 55 covers only the eligible current-employer 401(k) or 403(b) balance you enter for someone retiring at 55 or later. Traditional IRAs and a spouse’s accounts don’t qualify through them. We assume both partners live to your plan age unless you turn on the surviving-spouse test, which adds single filing, the larger Social Security check, survivor spending, optional pension continuation, and common-law or community-property cost-basis step-up.",
    ],
    [
      "Why is the target an 85% chance, not 100%?",
      "The chance is the share of 500 simulated markets in which your money lasts to your plan age. Aiming for 100% usually means saving much more, or spending much less, to cover rare bad cases that most people would handle by trimming spending for a while. 85% is a common planning target, not a rule or a guarantee.",
    ],
    [
      "What does the retirement model leave out?",
      "We leave out long-term-care costs (build them into your healthcare or spending inputs), Roth conversions, traditional IRA workplace-plan deductibility phase-outs (we treat traditional IRA contributions under “other saving” as deductible up to the annual IRA limit), state tax rules beyond the brackets, deductions, the main age and high-income limits and each state’s main retirement exclusion and Social Security rule (government-pension rules and most state credits are left out), home equity, and part-time work. Medicare income surcharges are estimates, because Medicare sets them from your tax return two years earlier. The optional Saver’s Match estimate assumes you qualify and doesn’t reduce contributions for recent account distributions. The surviving-spouse test is one what-if scenario, not a probability.",
    ],
  ],
  college: [
    [
      "How does the 529 college fund calculator work?",
      `It projects a 529 plan or index-fund account with monthly deposits growing at the annual return you enter (net of any expense ratio you enter in Assumptions) for up to four children side by side. Unlike a regular taxable account, 529 growth is federal-tax-free when you spend it on qualified education costs. School-tier targets start from College Board ${COLLEGE_DATA_YEAR} to ${COLLEGE_DATA_YEAR + 1} national averages and rise around 5% a year.`,
    ],
    [
      "Why do projections stop at age 18 with a steady return?",
      "Each child’s target is the projected four-year cost (minus any expected aid you enter) saved by age 18. We don’t count growth during the college years, which errs on the safe side. Projections assume one steady return every year. Real markets don’t move in straight lines, and many 529 plans shift toward bonds as college gets closer, so treat these numbers as a long-run guide rather than a guarantee.",
    ],
    [
      "How do you estimate state 529 tax deductions and credits?",
      `We use ${STATE_TAX_DATA_YEAR} state deduction caps, tax credit rates, per-child or per-return limits, and tax-parity rules across all 50 states and DC. You can edit the default state tax rate in the calculator to match your bracket, or check every state on our 50-state 529 rules page.`,
    ],
    [
      "What’s the difference between Future $ and Today’s $?",
      "Future $ shows the actual balances in the year each child turns 18 (or when you retire). Today’s $ divides those future numbers back by inflation so you can read everything in today’s buying power. Switching views never changes your underlying savings plan, monthly deposit needed, or chance of lasting.",
    ],
  ],
  privacy: [
    [
      "Do my numbers ever leave my browser?",
      "No. Fundly has no accounts, logins, or backend database. Every calculation, market run, chart, CSV export, and printable PDF happens locally on your device. We count aggregate page visits with cookieless Cloudflare Web Analytics, which strips URL fragments and never sees anything you type.",
    ],
    [
      "How do share links work without a server?",
      "When you copy a share link, we put your inputs right into the URL after #p= or #r=. Browsers don’t send that part of a link to web servers. For public posts, pick Anonymized (removes personal names) or Blank template (removes names and personal balances). Full legal and privacy terms live on our Terms & Privacy page.",
    ],
  ],
};
const allAboutFaqs = [...aboutFaqs.retirement, ...aboutFaqs.college, ...aboutFaqs.privacy];
const aboutJsonLd = {
  "@context": "https://schema.org",
  "@type": "FAQPage",
  mainEntity: allAboutFaqs.map(([q, a]) => ({
    "@type": "Question",
    name: q,
    acceptedAnswer: { "@type": "Answer", text: a },
  })),
};
const renderFaqList = (items, openFirst = false) => items.map(([q, a], i) => `        <details class="faq"${openFirst && i === 0 ? " open" : ""}>
          <summary><span>${esc(q)}</span><span class="chev" aria-hidden="true">▾</span></summary>
          <p>${esc(a)}</p>
        </details>`).join("\n");

const aboutHtml = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>About Fundly &amp; Frequently Asked Questions | Fundly</title>
  <meta name="description" content="How Fundly’s college 529 and retirement calculators work, what tax and Social Security rules they model, common FAQs, official sources, and privacy details." />
  <link rel="canonical" href="${SITE}/about/" />
  <link rel="icon" type="image/svg+xml" href="/icon.svg" />
  <meta property="og:title" content="About Fundly &amp; Frequently Asked Questions | Fundly" />
  <meta property="og:description" content="Methodology, assumptions, official sources, and FAQs for Fundly’s browser-local college and retirement planners." />
  <meta property="og:url" content="${SITE}/about/" />
  <meta property="og:image" content="${SITE}/og.png" />
  <script type="application/ld+json">${JSON.stringify(aboutJsonLd).replace(/</g, "\\u003c")}</script>
  <script src="/theme.js?v=2"></script>
  <style>
    :root { --bg:#F6F4EF; --panel:#FFFFFF; --edge:#E7E2D7; --ink:#1C1E24; --sub:#5F6672; --gold:#895F12; --jade:#127159; --pill:#F0ECE2; --control:#85827A; }
    :root[data-theme="dark"] { --bg:#0E1116; --panel:#161B22; --edge:#222A35; --ink:#F4F1EA; --sub:#9AA3B3; --gold:#E5B567; --jade:#4FC2A3; --pill:#1C232D; --control:#5E6B7E; }
    @media (prefers-color-scheme: dark) {
      :root:not([data-theme="light"]) { --bg:#0E1116; --panel:#161B22; --edge:#222A35; --ink:#F4F1EA; --sub:#9AA3B3; --gold:#E5B567; --jade:#4FC2A3; --pill:#1C232D; --control:#5E6B7E; }
    }
    * { box-sizing: border-box; }
    body { margin:0; background:var(--bg); color:var(--ink); font-family:system-ui,-apple-system,Segoe UI,sans-serif; line-height:1.6; }
    .wrap { max-width:1218px; margin:0 auto; padding:28px 20px 64px; }
    main { max-width:740px; }
    .top { display:flex; align-items:center; justify-content:space-between; gap:16px; margin-bottom:28px; flex-wrap:wrap; }
    .brand { color:var(--gold); font-family:ui-monospace,SFMono-Regular,Menlo,monospace; font-weight:700; font-size:13px; text-decoration:none; letter-spacing:.06em; }
    .nav { display:flex; flex-wrap:wrap; align-items:center; gap:10px 18px; }
    .nav a { color:var(--sub); text-decoration:none; font-size:13.5px; }
    .nav a:hover { color:var(--ink); }
    .theme-btn { align-items:center; justify-content:center; flex-shrink:0; width:36px; height:36px; padding:0; border-radius:8px; border:1px solid var(--control); background:var(--panel); color:var(--ink); cursor:pointer; box-shadow:0 1px 2px rgba(0,0,0,.05); transition:background .15s, border-color .15s, color .15s; }
    .theme-btn:not([hidden]) { display:flex; }
    @media (hover: hover) and (pointer: fine) { .theme-btn:hover { background:var(--bg); border-color:var(--gold); color:var(--gold); } }
    @media (pointer: coarse) { .theme-btn { width:44px; height:44px; } }
    h1 { font-family:Georgia,serif; font-size:clamp(28px,4.5vw,40px); line-height:1.12; margin:0 0 10px; letter-spacing:-.02em; }
    .lead { font-size:15px; color:var(--sub); margin:0 0 20px; max-width:62ch; }
    .jump { display:flex; flex-wrap:wrap; gap:8px; margin:0 0 28px; }
    .jump a { display:inline-block; padding:6px 12px; border-radius:8px; background:var(--pill); border:1px solid var(--edge); color:var(--ink); font-size:13px; font-weight:500; text-decoration:none; }
    .jump a:hover { border-color:var(--gold); color:var(--gold); }
    .sec { margin-bottom:28px; scroll-margin-top:20px; }
    h2 { font-family:Georgia,serif; font-size:22px; line-height:1.25; margin:0 0 12px; letter-spacing:-.01em; }
    .card { background:var(--panel); border:1px solid var(--edge); border-radius:14px; overflow:hidden; }
    details.faq { border-top:1px solid var(--edge); }
    details.faq:first-child { border-top:none; }
    details.faq summary { list-style:none; cursor:pointer; padding:16px 20px; display:flex; align-items:center; justify-content:space-between; gap:14px; font-size:15px; font-weight:600; color:var(--ink); line-height:1.4; }
    details.faq summary::-webkit-details-marker { display:none; }
    details.faq summary:hover { color:var(--gold); }
    details.faq .chev { color:var(--sub); font-size:13px; transition:transform .18s; flex-shrink:0; }
    details.faq[open] .chev { transform:rotate(180deg); }
    details.faq p { margin:0; padding:0 20px 18px; font-size:14.5px; color:var(--sub); line-height:1.65; }
    .src-card { background:var(--panel); border:1px solid var(--edge); border-radius:14px; padding:20px 22px; }
    .src-card ul { margin:0 0 14px; padding-left:20px; color:var(--sub); font-size:14px; }
    .src-card li { margin:6px 0; }
    .src-card p { margin:0; font-size:14px; color:var(--sub); }
    a { color:var(--gold); }
    .foot { margin-top:32px; font-size:12.5px; color:var(--sub); text-align:center; }
    .foot p { margin:0 auto 8px; max-width:68ch; line-height:1.55; }
    .foot a { color:var(--gold); text-decoration:underline; text-underline-offset:2px; }
    @media (hover: hover) and (pointer: fine) { .foot a { display:inline-flex; align-items:center; min-height:26px; } }
    @media (pointer: coarse) { .brand, .nav a, .jump a, .foot a, details.faq summary { min-height:44px; } .brand, .nav a, .jump a, .foot a { display:inline-flex; align-items:center; } .src-card a { display:inline-flex; align-items:center; min-height:44px; margin:-10px 0; padding:10px 0; box-sizing:border-box; } }
    @media (max-width:520px) { details.faq summary { padding:14px 16px; } details.faq p { padding:0 16px 16px; } .src-card { padding:18px 16px; } }
  </style>
</head>
<body>
  <div class="wrap">
    <header class="top">
      <a class="brand" href="/">◆ FUNDLY</a>
      <nav class="nav" aria-label="Primary">
        <a href="/#college">College calculator</a>
        <a href="/#retirement">Retirement calculator</a>
        <a href="/529-tax-deduction/">529 state rules</a>
        <a href="/legal/">Terms &amp; Privacy</a>
        <button type="button" class="theme-btn" data-theme-toggle hidden></button>
      </nav>
    </header>

    <main>
      <h1>About Fundly &amp; FAQs</h1>
      <p class="lead">How our college 529 and retirement planners work, what the math includes and leaves out, and how your numbers stay private in your browser.</p>

      <nav class="jump" aria-label="On this page">
        <a href="#retirement">Retirement FAQs</a>
        <a href="#college">College 529 FAQs</a>
        <a href="#privacy">Privacy &amp; sharing</a>
        <a href="#sources">Sources &amp; contact</a>
      </nav>

      <section id="retirement" class="sec" aria-labelledby="ret-h">
        <h2 id="ret-h">Retirement calculator FAQs</h2>
        <div class="card">
${renderFaqList(aboutFaqs.retirement, true)}
        </div>
      </section>

      <section id="college" class="sec" aria-labelledby="col-h">
        <h2 id="col-h">College 529 calculator FAQs</h2>
        <div class="card">
${renderFaqList(aboutFaqs.college, true)}
        </div>
      </section>

      <section id="privacy" class="sec" aria-labelledby="priv-h">
        <h2 id="priv-h">Privacy &amp; sharing</h2>
        <div class="card">
${renderFaqList(aboutFaqs.privacy, true)}
        </div>
      </section>

      <section id="sources" class="sec" aria-labelledby="src-h">
        <h2 id="src-h">Official sources &amp; contact</h2>
        <div class="src-card">
          <ul>
            <li><a href="https://www.irs.gov/newsroom/401k-limit-increases-to-25500-for-2027-ira-limit-remains-7500" target="_blank" rel="noopener noreferrer">IRS 2027 contribution limits</a> &amp; <a href="https://www.irs.gov/publications/p590b" target="_blank" rel="noopener noreferrer">IRS Pub. 590-B (RMDs)</a></li>
            <li><a href="https://www.ssa.gov/news/en/cola/factsheets/2027.html" target="_blank" rel="noopener noreferrer">SSA 2027 fact sheet</a> &amp; <a href="https://www.cms.gov/newsroom/fact-sheets/2027-medicare-parts-b-premiums-deductibles" target="_blank" rel="noopener noreferrer">CMS 2027 Medicare premiums</a></li>
            <li><a href="https://www.fidelity.com/viewpoints/retirement/how-much-do-i-need-to-retire" target="_blank" rel="noopener noreferrer">Fidelity retirement savings guidelines</a></li>
            <li><a href="https://research.collegeboard.org/trends/college-pricing" target="_blank" rel="noopener noreferrer">College Board, Trends in College Pricing ${COLLEGE_DATA_YEAR}</a></li>
            <li><a href="/529-tax-deduction/">50-state 529 tax rules (${STATE_TAX_DATA_YEAR})</a> via <a href="https://www.savingforcollege.com/article/how-much-is-your-state-s-529-plan-tax-deduction-really-worth" target="_blank" rel="noopener noreferrer">Saving for College</a> &amp; <a href="https://taxfoundation.org/data/all/state/state-income-tax-rates/" target="_blank" rel="noopener noreferrer">Tax Foundation</a></li>
          </ul>
          <p>Questions or feedback? Email <a href="mailto:fundlysavings@gmail.com">fundlysavings@gmail.com</a>. Full legal terms and open-source notices live in <a href="/legal/">Terms &amp; Privacy</a> and <a href="/licenses.txt">Licenses</a>.</p>
        </div>
      </section>
    </main>

    <footer class="foot">
      <p><a href="/#college">Open College Calculator →</a> · <a href="/#retirement">Open Retirement Calculator →</a> · <a href="/529-tax-deduction/">50-state 529 rules</a> · <a href="/legal/">Terms &amp; Privacy</a></p>
      <p>Fundly produces hypothetical estimates for educational use only. Nothing here is financial, investment, tax, or legal advice, and using the site does not create an advisory or fiduciary relationship. Tax laws, benefit formulas, and costs change over time, and all results are provided “as is” with no guarantee of accuracy, so check your numbers with a qualified professional before making financial decisions.</p>
    </footer>
  </div>
</body>
</html>
`;
writeFile("about/index.html", aboutHtml);

// 5. Write complete sitemap.xml into dist/
sitemapUrls.push({ loc: `${SITE}/about/`, priority: "0.7" });
sitemapUrls.push({ loc: `${SITE}/legal/`, priority: "0.3" });
const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${sitemapUrls.map((u) => `  <url><loc>${esc(u.loc)}</loc><lastmod>${today}</lastmod><changefreq>monthly</changefreq><priority>${u.priority}</priority></url>`).join("\n")}
</urlset>
`;
writeFile("sitemap.xml", sitemap);

// 6. Give the static reading pages the app's own fonts (the hashed files the app already ships).
const assets = fs.readdirSync(path.join(DIST, "assets"));
const font = (prefix) => {
  const file = assets.find((f) => f.startsWith(prefix) && f.endsWith(".woff2"));
  if (!file) throw new Error(`generate-seo: missing font ${prefix}`);
  return `/assets/${file}`;
};
const face = (family, prefix) => `@font-face{font-family:'${family}';src:url(${font(prefix)}) format('woff2-variations');font-weight:100 900;font-display:swap}`;
const staticFonts = `<style>${face("Fraunces Variable", "fraunces-latin-standard-normal")}${face("Geist Variable", "geist-latin-wght-normal")}
body{font-family:'Geist Variable',system-ui,sans-serif}h1,h2{font-family:'Fraunces Variable',Georgia,serif}</style>`;
for (const page of ["about/index.html", "529-tax-deduction/index.html", "legal/index.html", "404.html"]) {
  const file = path.join(DIST, page);
  fs.writeFileSync(file, fs.readFileSync(file, "utf8").replace("</head>", `${staticFonts}\n</head>`), "utf8");
}

console.log(`Generated SEO pages: ${statesSorted.length} states + 1 hub + ${RETIREMENT_SEO_PAGES.length} retirement guides (${sitemapUrls.length} URLs in sitemap.xml).`);
