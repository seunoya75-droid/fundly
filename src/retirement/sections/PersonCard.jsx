import { LIMITS, NAME_MAX, claimFactor, isRetiredNow } from "../../retireEngine.js";
import { C, Chevron, CurrencyInput, F, Field, LockRow, fmt } from "../../ui.jsx";
import { BAR_PCT } from "../constants.js";
import { Seg } from "../parts.jsx";

export function PersonCard({ p, i, n, needs, nm, pcol, pink, res, setP, setSsOpen, ssOpen }) {
    const who = nm(i), col = pcol(i);
    const defAnnual = ((p.lock && needs[i] != null ? needs[i].defPct : p.defPct) / 100) * p.income;
    const cap = (LIMITS.deferral + (p.age >= 60 && p.age <= 63 ? LIMITS.superCatchUp : p.age >= 50 ? LIMITS.catchUp : 0));
    const retiredNow = isRetiredNow(p);
    const need = needs[i]; // undefined while the worker is solving
    const lockedOn = p.lock && need != null;
    const shownDef = lockedOn ? need.defPct : p.defPct;
    const shownOther = lockedOn ? need.otherMo : p.otherMo;
    const ssMonthly = res.pia[i] * claimFactor(res.ssStart[i]);
    const collecting = p.claimAge <= p.age;
    const ssKey = `ss${i}`;
    const defMo = Math.round(defAnnual / 12);
    const needAmt = need ? `${fmt(need.monthly)}/mo (${Math.round(need.pctPay)}% of pay)` : "";
    const needTxt = need === undefined ? `finding the saving for an ${BAR_PCT}% chance…`
      : need === null ? `Saving alone can’t reach an ${BAR_PCT}% chance. Try retiring later or spending less`
        : need.monthly === 0 ? `already at ${BAR_PCT}%+ with no new saving`
          : lockedOn ? `✓ locked at ${fmt(need.monthly)}/mo · ${Math.round(need.pctPay)}% of pay (hits ${BAR_PCT}% chance)` : `lock to the saving for an ${BAR_PCT}% chance · ${needAmt}`;
    return (
      <div key={i} style={n === 2
        ? { marginTop: 18, border: `1px solid ${C.panelEdge}`, borderTop: `3px solid ${col}`, borderRadius: 14, padding: "15px 16px 17px" }
        : { marginTop: 16, paddingTop: 18, borderTop: `1px solid ${C.panelEdge}` }}>
        {n === 2 && (
          <>
            <div style={{ display: "flex", alignItems: "center", gap: 9, marginBottom: 14 }}>
              <span style={{ width: 9, height: 9, borderRadius: "50%", background: col, flexShrink: 0 }} />
              <span style={{ fontFamily: F.serif, fontSize: 17, color: C.ink, fontWeight: 600 }}>{who}</span>
            </div>
            <input type="text" value={p.name} maxLength={NAME_MAX} aria-label={`Person ${i + 1} name`} placeholder={i === 0 ? "Your name (optional)" : "Partner’s name (optional)"}
              onChange={(e) => setP(i, { name: e.target.value })}
              style={{ width: "100%", boxSizing: "border-box", background: C.bg, border: `1px solid ${C.controlEdge}`, borderRadius: 8, padding: "10px 12px", color: C.ink, fontFamily: F.sans, fontSize: 14, marginBottom: 18, outline: "none" }} />
          </>
        )}
        <Field who={who} label="Current age" value={p.age} onChange={(v) => setP(i, { age: v })} min={20} max={retiredNow ? 85 : 70} step={1} suffix=" yrs" accent={col} limits={[18, 85]} />
        <div style={{ marginBottom: 18 }}>
          <Seg label={`${who} — working or retired`} value={retiredNow ? "ret" : "work"} accent={col} ink={C.ink} tint={C.neutralTint}
            onChange={(v) => {
              setP(i, v === "ret" ? { retAge: p.age } : { retAge: p.age < 67 ? Math.max(67, p.age + 1) : Math.min(Math.max(80, p.age + 1), p.age + 1) });
              if (v === "ret") setSsOpen((o) => ({ ...o, [ssKey]: true }));
            }}
            options={[{ v: "work", l: "Still working" }, { v: "ret", l: "Already retired" }]} />
        </div>
        {!retiredNow && <Field who={who} label="Retire at" value={p.retAge} onChange={(v) => setP(i, { retAge: v })} min={Math.max(p.age + 1, 40)} max={Math.max(75, p.age + 1)} step={1} suffix=" yrs" accent={col} limits={[Math.max(p.age + 1, 40), Math.max(80, p.age + 1)]}
          warn={(v) => (v < 60 && v >= 55 ? "Before age 59½, only the eligible balance in your current employer’s 401(k) or 403(b) is modeled as exempt under the Rule of 55." : v < 55 ? "Under 55, pre-tax withdrawals carry a 10% penalty in this model, so it draws taxable and Roth money first." : null)} />}
        {(!retiredNow || p.ssMode === "est") && (
          <>
            <CurrencyInput who={who} label={retiredNow ? "Final salary" : "Salary today"} hint={retiredNow ? "only used to estimate Social Security" : "before tax, per year"} value={p.income} onChange={(v) => setP(i, { income: v })} base={250000} step={1000} accent={col} />
            {retiredNow && (
              <div style={{ marginTop: -12, marginBottom: 16 }}>
                <button type="button" className="tap" onClick={() => { setP(i, { ssMode: "manual" }); setSsOpen((o) => ({ ...o, [ssKey]: true })); }}
                  style={{ background: "transparent", border: "none", padding: 0, color: C.goldInk, cursor: "pointer", fontFamily: F.sans, fontSize: 12, textDecoration: "underline", textAlign: "left" }}>
                  Know your monthly Social Security check? Enter it instead →
                </button>
              </div>
            )}
          </>
        )}

        <div style={{ height: 1, background: C.panelEdge, margin: "6px 0 16px" }} />
        <div style={{ fontFamily: F.sans, fontSize: 12, color: C.sub, letterSpacing: ".08em", textTransform: "uppercase", fontWeight: 600, marginBottom: 12 }}>Saved so far</div>
        <CurrencyInput who={who} label="Pre-tax (401(k), traditional IRA)" value={p.preTax} onChange={(v) => setP(i, { preTax: v })} base={1000000} step={5000} accent={C.palette[3]} noSlider />
        {p.retAge >= 55 && p.retAge < 60 && <CurrencyInput who={who} label="Of that, eligible current-employer 401(k) / 403(b)" hint="Rule of 55 eligible balance, counted first; included above" value={p.rule55 || 0} onChange={(v) => setP(i, { rule55: v })} base={p.preTax || 100000} step={2500} accent={C.palette[3]} noSlider />}
        <CurrencyInput who={who} label="Roth (Roth 401(k), Roth IRA)" value={p.roth} onChange={(v) => setP(i, { roth: v })} base={500000} step={2500} accent={C.palette[1]} noSlider />
        {n === 1 && <CurrencyInput who={who} label="Taxable (brokerage, savings)" value={p.taxable} onChange={(v) => setP(i, { taxable: v })} base={500000} step={2500} accent={C.steel} noSlider />}

        {!retiredNow && <>
        <div style={{ height: 1, background: C.panelEdge, margin: "6px 0 16px" }} />
        <div style={{ fontFamily: F.sans, fontSize: 12, color: C.sub, letterSpacing: ".08em", textTransform: "uppercase", fontWeight: 600, marginBottom: 12 }}>Saving from now</div>
        <Field who={who} label="401(k) / 403(b) contribution" value={shownDef} onChange={(v) => setP(i, { defPct: v })} min={0} max={40} step={1} suffix="% of pay" accent={col} limits={[0, 100]} disabled={lockedOn} decimal
          warn={() => (defAnnual > cap
            ? `That’s ${fmt(defAnnual)}/yr, which is over the ${fmt(cap)} 2027 limit for your age. The excess is still saved in a taxable account.`
            : p.matchPct > 0 && p.matchMode !== "auto" && shownDef < p.matchPct
              ? `Contributing ${shownDef}% only captures ${shownDef}% of your ${p.matchPct}% match. If your employer’s ${p.matchPct}% is automatic, switch it under More saving options.`
              : null)} />
        {need === null
          ? <div style={{ fontSize: 12, color: C.sub, fontFamily: F.sans, marginBottom: 8 }}>{needTxt}.</div>
          : (
            <>
              <LockRow on={lockedOn} color={pink(i)} need={need?.monthly ?? 0} onClick={() => setP(i, { lock: !p.lock })} disabled={(need?.monthly === 0 || need === undefined) && !p.lock} text={needTxt} />
              {lockedOn && shownOther > 0 && (
                <div style={{ fontSize: 12, color: C.sub, fontFamily: F.sans, margin: "0 0 8px 40px", lineHeight: 1.45 }}>
                  Split: <span style={{ fontFamily: F.mono, color: C.ink }}>{fmt(defMo)}/mo</span> in 401(k) ({shownDef}%) + <span style={{ fontFamily: F.mono, color: C.ink }}>{fmt(shownOther)}/mo</span> in other saving.
                </div>
              )}
            </>
          )}
        <button onClick={() => setSsOpen((o) => ({ ...o, [ssKey + "more"]: !o[ssKey + "more"] }))} aria-expanded={!!ssOpen[ssKey + "more"]} className="tap"
          style={{ width: "100%", display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10, background: "transparent", border: "none", cursor: "pointer", padding: "4px 0 8px", textAlign: "left", fontFamily: F.sans, fontSize: 13, color: C.goldInk, fontWeight: 600 }}>
          <span>More saving options</span>
          <span style={{ display: "flex", alignItems: "center", gap: 6, color: C.sub, fontWeight: 400, fontSize: 12 }}>{!ssOpen[ssKey + "more"] && [p.matchPct > 0 && `${p.matchPct}% ${p.matchMode === "auto" ? "auto" : "match"}`, p.rothShare > 0 && `${p.rothShare}% Roth`, shownOther > 0 && `${fmt(shownOther)}/mo other`].filter(Boolean).join(" · ") || (!ssOpen[ssKey + "more"] ? "none set" : "")}<Chevron open={!!ssOpen[ssKey + "more"]} /></span>
        </button>
        {ssOpen[ssKey + "more"] && <div>
        <label style={{ display: "flex", alignItems: "flex-start", gap: 8, margin: "0 0 14px", fontSize: 12, color: C.sub, fontFamily: F.sans, lineHeight: 1.45, cursor: "pointer" }}>
          <input type="checkbox" checked={!!p.saverMatchEligible} onChange={(e) => setP(i, { saverMatchEligible: e.target.checked })} aria-label={`${who} — Assume Saver’s Match eligibility`} />
          <span>Include 2027 Saver’s Match if eligible (18+, not a student or dependent; up to $1,000 for {who})</span>
        </label>
        <Field who={who} label="Employer contribution" value={p.matchPct} onChange={(v) => setP(i, { matchPct: v })} min={0} max={10} step={0.5} suffix="% of pay" accent={col} limits={[0, 30]} />
        {p.matchPct > 0 && (
          <div style={{ margin: "-6px 0 18px" }}>
            <Seg label={`${who} — employer contribution type`} value={p.matchMode || "match"} onChange={(v) => setP(i, { matchMode: v })} accent={col} ink={C.ink} tint={C.neutralTint}
              options={[{ v: "match", l: "Match" }, { v: "auto", l: "Automatic" }]} />
            <div style={{ fontSize: 12, color: p.matchMode !== "auto" && shownDef < p.matchPct ? C.goldInk : C.sub, fontFamily: F.sans, marginTop: 6, lineHeight: 1.45 }}>
              {p.matchMode === "auto"
                ? "Non-elective: paid as a % of pay even if you contribute 0%."
                : shownDef < p.matchPct
                  ? `Capped at your ${shownDef}% deferral (needs ${p.matchPct}%+ to get the full ${p.matchPct}%).`
                  : "Matches your 401(k) deferral dollar-for-dollar up to this % of pay."}
            </div>
          </div>
        )}
        <Field who={who} label="Roth share of contribution" value={p.rothShare} onChange={(v) => setP(i, { rothShare: v })} min={0} max={100} step={10} suffix="%" accent={C.palette[1]} limits={[0, 100]} />
        <CurrencyInput who={who} label="Other saving, per month" hint="IRA or brokerage" value={shownOther} onChange={(v) => setP(i, { otherMo: v })} base={2000} step={25} accent={col} disabled={lockedOn} />
        {lockedOn && (
          <div style={{ fontSize: 12, color: C.sub, fontFamily: F.sans, margin: "-12px 0 14px", lineHeight: 1.45 }}>
            {shownOther > 0
              ? <>Locked overflow above your {fmt(defMo)}/mo 401(k) ({fmt(defMo)} + {fmt(shownOther)} = <strong style={{ color: C.ink, fontFamily: F.mono }}>{fmt(need.monthly)}/mo</strong> total).</>
              : <>Locked at $0 because {fmt(need.monthly)}/mo fits inside your 401(k) limit.</>}
          </div>
        )}
        {shownOther > 0 && (
          <Seg label={`${who} — where other saving goes`} value={p.otherDest} onChange={(v) => setP(i, { otherDest: v })} accent={col} ink={C.ink} tint={C.neutralTint}
          options={[{ v: "roth", l: "Roth IRA" }, { v: "trad", l: "Trad. IRA" }, { v: "taxable", l: "Taxable" }]} />
        )}
        </div>}
        </>}

        <div style={{ height: 1, background: C.panelEdge, margin: "20px 0 14px" }} />
        <button className="tap-ctrl" onClick={() => setSsOpen((o) => ({ ...o, [ssKey]: !o[ssKey] }))} aria-expanded={!!ssOpen[ssKey]}
          style={{ width: "100%", display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10, background: "transparent", border: "none", cursor: "pointer", padding: 0, textAlign: "left" }}>
          <span style={{ fontFamily: F.sans, fontSize: 12, color: C.sub, letterSpacing: ".08em", textTransform: "uppercase", fontWeight: 600 }}>Social Security &amp; pension</span>
          <span style={{ display: "flex", alignItems: "center", gap: 8 }}>
            {!ssOpen[ssKey] && <span style={{ fontFamily: F.mono, fontSize: 12, color: C.ink }}>{fmt(ssMonthly)}/mo {collecting ? "now" : `at ${res.ssStart[i]}`}</span>}
            <Chevron open={!!ssOpen[ssKey]} />
          </span>
        </button>
        {ssOpen[ssKey] && (
          <div style={{ marginTop: 14 }}>
            <Seg label={`${who} — how to set Social Security`} value={p.ssMode} onChange={(v) => setP(i, { ssMode: v })} accent={col} ink={C.ink} tint={C.neutralTint}
              options={[{ v: "est", l: "Estimate from salary" }, { v: "manual", l: "I have my SSA figure" }]} />
            <div style={{ height: 14 }} />
            {p.ssMode === "manual"
              ? (collecting
                ? <CurrencyInput who={who} label="Your monthly check now" hint="total, incl. any spousal part" value={Math.round(p.ssPia * claimFactor(Math.min(70, Math.max(62, p.claimAge))))} onChange={(v) => setP(i, { ssPia: Math.min(12000, v / claimFactor(Math.min(70, Math.max(62, p.claimAge)))) })} base={6000} step={25} accent={col} />
                : <CurrencyInput who={who} label="Monthly benefit at age 67" hint="from ssa.gov, today’s $" value={p.ssPia} onChange={(v) => setP(i, { ssPia: Math.min(12000, v) })} base={5000} step={25} accent={col} />)
              : <div style={{ fontSize: 12, color: C.sub, fontFamily: F.sans, lineHeight: 1.5, marginBottom: 14 }}>Estimated benefit at 67: <strong style={{ color: C.ink, fontFamily: F.mono }}>{fmt(res.pia[i])}/mo</strong> in today’s $, from your pay. Have a statement from ssa.gov? Switch above to use it.</div>}
            {p.ssMode === "est" && <Field who={who} label="Years of covered earnings" value={p.ssYears} onChange={(v) => setP(i, { ssYears: v })} min={0} max={35} step={1} suffix="yrs" accent={col} limits={[0, 35]} hint="Salary estimate; SSA averages 35 years, with zeros for missing years." />}
            <Field who={who} label={collecting ? "Started Social Security at" : "Claim Social Security at"} value={p.claimAge} onChange={(v) => setP(i, { claimAge: v })} min={62} max={70} step={1} suffix=" yrs" accent={col} limits={[62, 70]} />
            <div style={{ fontSize: 12, color: C.sub, fontFamily: F.sans, lineHeight: 1.5, margin: "-8px 0 16px" }}>
              {collecting
                ? <>Already collecting since {res.ssStart[i]}: <strong style={{ color: C.ink, fontFamily: F.mono }}>{fmt(ssMonthly)}/mo</strong> in today’s $ ({Math.round(claimFactor(res.ssStart[i]) * 100)}% of the age-67 amount), rising with inflation.</>
                : <>Starts at {res.ssStart[i]}{res.ssStart[i] !== p.claimAge ? (res.ssStart[i] < p.retAge ? " (earnings test ends at 67)" : " (not before you stop working)") : ""}: <strong style={{ color: C.ink, fontFamily: F.mono }}>{fmt(ssMonthly)}/mo</strong> in today’s ${claimFactor(res.ssStart[i]) !== 1 ? <> ({Math.round(claimFactor(res.ssStart[i]) * 100)}% of the age-67 amount)</> : null}.{p.age >= 62 ? ` Already collecting? Set the age you started.` : ""}</>}
            </div>
            <CurrencyInput who={who} label="Pension, per month" hint="today’s $, optional" value={p.pension} onChange={(v) => setP(i, { pension: v })} base={5000} step={50} accent={col} />
            {p.pension > 0 && (
              <>
                <Field who={who} label="Pension starts at" value={p.pensionAge} onChange={(v) => setP(i, { pensionAge: v })} min={50} max={75} step={1} suffix=" yrs" accent={col} limits={[50, 80]} />
                <label style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 12.5, color: C.sub, fontFamily: F.sans, cursor: "pointer" }}>
                  <input type="checkbox" checked={p.pensionCola} onChange={(e) => setP(i, { pensionCola: e.target.checked })} aria-label={`${who} — pension has cost-of-living increases`} /> Rises with inflation after it starts
                </label>
              </>
            )}
          </div>
        )}
      </div>
    );
  }
