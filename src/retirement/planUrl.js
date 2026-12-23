import { decodeB64, encodeB64 } from "../ui.jsx";
import { planDefaults, sanitizePlan } from "../retireEngine.js";

// ── URL state: #r=<base64 JSON {p: plan, d: 1 for Today's $}> ──────────────────────────────────
export const encodePlan = (plan, real) => encodeB64({ p: { ...plan, people: plan.people.slice(0, plan.hh) }, d: real ? 1 : 0 });

export const DEFAULT_ENCODED = encodePlan(planDefaults(), false);

export function parseHash() {
  try {
    if (typeof location !== "undefined" && location.hash.startsWith("#r=")) {
      const o = decodeB64(location.hash.slice(3));
      if (o && o.p && typeof o.p === "object") return { plan: sanitizePlan(o.p), real: o.d !== 0 };
    }
  } catch { /* ignore malformed links */ }
  return null;
}
