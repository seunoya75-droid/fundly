// Pure college-planner math and share-link encoding (no React), so it can be unit-tested.
// Data tables (COLLEGE costs, STATE_TAX rules) stay in College.jsx with the annual refresh.

export const MAX_KIDS = 4;
export const NAME_MAX = 24;
export const TAX_RATE_MAX = 15; // % — above any state's top marginal rate

const num = (v, lo, hi, d) => (typeof v === "number" && isFinite(v) ? Math.min(hi, Math.max(lo, v)) : d);

export function realRate(nominalPct, inflationPct) {
  return ((1 + nominalPct / 100) / (1 + inflationPct / 100) - 1) * 100;
}

// Monthly rate that compounds to exactly `ratePct` over a year.
export const monthlyRate = (ratePct) => Math.pow(1 + ratePct / 100, 1 / 12) - 1;

// Full inflated 4-year cost for a child starting college `yrs` from now: years yrs … yrs+3
// at `annualToday` grown by `g` per year. g = 0 is the plain sum.
export function fourYrFuture(annualToday, yrs, g) {
  if (g === 0) return annualToday * 4;
  return annualToday * Math.pow(1 + g, yrs) * (Math.pow(1 + g, 4) - 1) / g;
}

// Monthly compounding at a constant rate until age 18; one point per year.
// When inflPct > 0, returns values in today's dollars: each balance is deflated by
// (1 + infl)^(years out), while principal sums the present value of the starting balance
// (today) plus each monthly deposit deflated from the month it is made.
export function project(currentAge, startBalance, monthly, ratePct, inflPct = 0) {
  const months = Math.max(0, (18 - currentAge) * 12);
  const r = monthlyRate(ratePct);
  const infl = inflPct / 100;
  const out = [];
  let bal = startBalance, principal = startBalance, realPrincipal = startBalance;
  for (let m = 0; m <= months; m++) {
    if (m > 0) {
      bal = bal * (1 + r) + monthly;
      principal += monthly;
      realPrincipal += infl > 0 ? monthly / Math.pow(1 + infl, m / 12) : monthly;
    }
    if (m % 12 === 0) {
      const yrs = m / 12;
      const f = infl > 0 ? Math.pow(1 + infl, yrs) : 1;
      const dBal = bal / f;
      const dPrin = infl > 0 ? realPrincipal : principal;
      out.push({ age: currentAge + yrs, balance: dBal, principal: dPrin, interest: dBal - dPrin });
    }
  }
  return out;
}

export function finalBalance(currentAge, startBalance, monthly, ratePct) {
  const months = Math.max(0, (18 - currentAge) * 12);
  const r = monthlyRate(ratePct);
  let bal = startBalance;
  for (let m = 1; m <= months; m++) bal = bal * (1 + r) + monthly;
  return bal;
}

// Monthly deposit that reaches `goal` at 18 (never negative); null with no saving months left.
export function solveMonthly(currentAge, startBalance, ratePct, goal) {
  const months = Math.max(0, (18 - currentAge) * 12);
  if (months === 0) return null;
  const base = finalBalance(currentAge, startBalance, 0, ratePct);
  const perDollar = finalBalance(currentAge, startBalance, 1, ratePct) - base;
  if (perDollar <= 0) return null;
  return Math.max(0, (goal - base) / perDollar);
}

// A user-typed marginal rate (%): blank → null (use the state's default), otherwise 0…TAX_RATE_MAX.
export function clampTaxRate(v) {
  if (v === "" || v == null) return null;
  const n = Number(v);
  return isFinite(n) ? Math.min(TAX_RATE_MAX, Math.max(0, n)) : null;
}

// Estimated annual state tax saving from the household's 529 contributions.
// childrenAnnual = each child's yearly contribution. Caps apply per return when
// perReturn is set, otherwise per beneficiary — for both deductions and credits.
// rateOverride is a fraction (0.05 = 5%) and is clamped like the input.
// income is the household's salary (standing in for adjusted gross income); 0 or missing keeps each state's middle assumption.
export function stateTaxSaving(info, childrenAnnual, joint, rateOverride, income) {
  const total = childrenAnnual.reduce((a, b) => a + b, 0);
  if (!info || info.type === "none" || total <= 0) return 0;
  if (info.type === "credit") {
    const max = joint ? info.maxJ : info.maxS;
    const pct = income > 0 && info.pctByIncome ? info.pctByIncome.find(([upTo]) => income <= upTo)[1] : info.pct;
    return info.perReturn === false
      ? childrenAnnual.reduce((s, a) => s + Math.min(a * pct, max), 0)
      : Math.min(total * pct, max);
  }
  const cap = joint ? info.capJ : info.capS;
  const rate = rateOverride != null && isFinite(rateOverride) ? Math.min(TAX_RATE_MAX / 100, Math.max(0, rateOverride)) : info.rate;
  const deductible = info.perReturn
    ? Math.min(total, cap)
    : childrenAnnual.reduce((s, a) => s + Math.min(a, cap), 0);
  const altMax = info.altCredit ? (income > 0 ? info.altCredit.maxFor(income, joint) : info.altCredit.max) : 0;
  const alt = info.altCredit ? Math.min(total * info.altCredit.pct, altMax) : 0;
  return Math.max(deductible * rate, alt);
}

// Age at which a balance series first reaches a goal (linear-interpolated between
// yearly points); null if it never does or already starts at/above the goal.
export function goalCrossAge(series, goal) {
  if (!(goal > 0) || series.length < 2 || series[0].balance >= goal) return null;
  for (let i = 1; i < series.length; i++) {
    if (series[i].balance >= goal && series[i - 1].balance < goal) {
      const { age: a0, balance: b0 } = series[i - 1];
      const { age: a1, balance: b1 } = series[i];
      return b1 === b0 ? a1 : a0 + ((goal - b0) / (b1 - b0)) * (a1 - a0);
    }
  }
  return null;
}

// Highest value the chart must show: every point's balance and contributions (with a
// negative return the start can be the peak, and contributions can sit above the balance).
// Contributions count only where they are drawn (withPrincipal: the single-child view).
export function chartPeak(seriesList, withPrincipal = true) {
  let m = 1;
  for (const s of seriesList) for (const p of s) m = Math.max(m, p.balance, withPrincipal ? p.principal : 0);
  return m;
}

export const DEFAULT_AGES = [4, 9, 6, 12];
export const DEFAULT_START = [2000, 5000, 1000, 3000];
export const DEFAULT_MONTHLY = [450, 400, 350, 350];
export const childDefaults = (i) => ({
  name: "", age: DEFAULT_AGES[i] ?? 8, start: DEFAULT_START[i] ?? 1000,
  monthly: DEFAULT_MONTHLY[i] ?? 300, lock: false, goalOverride: null,
});

// Share a scenario via the URL hash (static-host friendly; no backend).
// Keys: c children, s school, r return %, i inflation %, d Today's $, a aid %;
// optional f annual fee % (only when > 0), ts state code, tj joint filing, tr marginal-rate override % (only when a state is chosen,
// so plans without fees or a state encode exactly as before).
export function encodeState(s) {
  try {
    const o = { c: s.c, s: s.s, r: s.r, i: s.i, d: s.d, a: s.a };
    if (s.f > 0) o.f = s.f;
    if (s.ts) { o.ts = s.ts; o.tj = !!s.tj; if (s.tr != null) o.tr = s.tr; if (s.ti > 0) o.ti = s.ti; }
    const j = JSON.stringify(o);
    // Plain printable-ASCII JSON without "%" round-trips through the decoder
    // (decodeURIComponent is the identity on it) and is ~3x shorter than the URI-escaped form.
    if (/^[\x20-\x7e]*$/.test(j) && !j.includes("%")) return btoa(j);
    return btoa(encodeURIComponent(j));
  } catch { return ""; }
}

// Strip only personal names for anonymized peer/forum sharing (keeps numbers & assumptions).
export function stripCollegeAnon(s) {
  return {
    ...s,
    ti: 0, // household income is personal
    c: (Array.isArray(s.c) ? s.c : []).map((k) => ({ ...k, name: "" })),
  };
}

// Strip personal names, starting balances, monthly deposits, and custom dollar goals for
// template sharing — keeps household shape (ages, lock, school tier, assumptions, state tax rules).
export function stripCollegeTemplate(s) {
  return {
    ...s,
    ti: 0,
    c: (Array.isArray(s.c) ? s.c : []).map((k, i) => {
      const d = childDefaults(i);
      return {
        ...k,
        name: "",
        start: d.start,
        monthly: d.monthly,
        goalOverride: null,
      };
    }),
  };
}

// Shared/hand-edited links are untrusted: coerce every field into its valid range.
// isState(code) says whether a state code exists in the tax table.
export function sanitizeBoot(o, isState = () => false) {
  const ts = typeof o.ts === "string" && isState(o.ts) ? o.ts : "";
  return {
    c: o.c.map((c, i) => {
      const d = childDefaults(i), k = c && typeof c === "object" ? c : {};
      const go = k.goalOverride == null ? null : num(k.goalOverride, 0, 1e10, null);
      return {
        name: typeof k.name === "string" ? k.name.replace(/[\r\n\t\x00-\x1f\x7f]+/g, " ").slice(0, NAME_MAX) : "",
        age: Math.round(num(k.age, 0, 17, d.age)),
        start: Math.round(num(k.start, 0, 1e9, d.start)),
        monthly: Math.round(num(k.monthly, 0, 1e9, d.monthly)),
        lock: !!k.lock,
        goalOverride: go != null && go > 0 ? Math.round(go) : null,
      };
    }),
    s: typeof o.s === "string" ? o.s : undefined, // the planner checks it against its own COLLEGE table
    r: num(o.r, -5, 30, 7),
    f: num(o.f, 0, 5, 0),
    i: num(o.i, 0, 20, 2.5),
    d: !!o.d,
    a: num(o.a, 0, 80, 0),
    ts,
    tj: ts ? o.tj !== false : true,
    tr: ts && o.tr != null ? clampTaxRate(o.tr) : null,
    ti: ts && Number.isFinite(o.ti) ? Math.round(Math.min(1e9, Math.max(0, o.ti))) : 0,
  };
}

// Decode "#p=…" (new compact or old URI-escaped links); null for anything else or malformed.
export function parseHash(hash, isState) {
  try {
    if (typeof hash === "string" && hash.startsWith("#p=") && hash.length <= 8192) {
      const o = JSON.parse(decodeURIComponent(atob(hash.slice(3))));
      if (o && typeof o === "object" && Array.isArray(o.c) && o.c.length >= 1 && o.c.length <= MAX_KIDS) return sanitizeBoot(o, isState);
    }
  } catch { /* ignore malformed links */ }
  return null;
}

// One CSV cell: RFC-4180 quoting, and text starting with = + - @ (even after leading
// whitespace) or a tab/CR/LF is prefixed with ' so Excel/Sheets don't run it as a formula.
// Plain numbers (e.g. -5) stay numbers.
export function csvCell(v) {
  let t = String(v ?? "");
  if (!/^[-+]?\d+(\.\d+)?$/.test(t) && (/^[\s]*[=+\-@]/.test(t) || /^[\t\r\n]/.test(t))) t = "'" + t;
  return /[",\r\n]/.test(t) ? `"${t.replace(/"/g, '""')}"` : t;
}

// One CSV "#" metadata row: prepend "# " inside column 0 BEFORE RFC-4180 quoting so commas
// or newlines in user-supplied names cannot break out of quotes into column B or the next row.
export function csvCommentRow(cols) {
  return cols.map((v, i) => csvCell(i === 0 ? "# " + String(v ?? "") : v)).join(",");
}
