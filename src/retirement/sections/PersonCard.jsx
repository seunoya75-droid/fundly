import { useEffect, useRef } from "react";
import { BASE_YEAR, LIMITS, NAME_MAX, claimFactor, isRetiredNow } from "../../retireEngine.js";
import { C, CurrencyInput, Field, LockRow, fmt, fmtK } from "../../ui.jsx";
import { BAR_PCT } from "../constants.js";
import { Collapse, Seg, SetupGroup, SetupToggle } from "../parts.jsx";

export function PersonCard({ p, i, n, needs, nm, pcol, pink, res, setP, setSsOpen, ssOpen }) {
    const who = nm(i), col = pcol(i);
    // Rounded to cents so pct x income never lands a float step above the limit (e.g. 17% of 150000).
    const defAnnual = Math.round(((p.lock && needs[i] != null ? needs[i].defPct : p.defPct) / 100) * p.income * 100) / 100;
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
    // Setup groups sit behind one summary row each. Only the balances are open on the untouched example plan (they are what a first
    // visit changes first, and the other rows already show their values); they fold into their summary after the first edit, and any
    // group stays open once the visitor opens or edits it. The Rule-of-55 case keeps the balances open because its note needs to be seen.
    const balKey = `${ssKey}bal`, savKey = `${ssKey}sav`;
    const balOpen = ssOpen[balKey] ?? (p.retAge >= 55 && p.retAge < 60);
    const savOpen = ssOpen[savKey] ?? false;
    // Entering the Rule-of-55 ages (typed, or applied from "What would it take") reopens balances folded earlier.
    const in55 = p.retAge >= 55 && p.retAge < 60, was55 = useRef(in55);
    useEffect(() => {
      if (in55 && !was55.current) setSsOpen((o) => { if (o[balKey] !== false) return o; const next = { ...o }; delete next[balKey]; return next; });
      was55.current = in55;
    }, [in55]); // eslint-disable-line react-hooks/exhaustive-deps
    // In a couple each person is one summary row ("You  41 → 67 · $90k/yr"): the first person is open, the partner folded until opened.
    const cardKey = `${ssKey}card`;
    const cardOpen = n === 2 ? (ssOpen[cardKey] ?? i === 0) : true;
    const cardSummary = `${p.age}${retiredNow ? ", retired" : ` → ${p.retAge}`}${p.income > 0 && !retiredNow ? ` · ${fmtK(p.income)}/yr` : ""}`;
    const toggleGroup = (key, open) => () => setSsOpen((o) => ({ ...o, [key]: !open }));
    const pinGroup = (key) => () => setSsOpen((o) => (o[key] === undefined ? { ...o, [key]: true } : o));
    const balTotal = (p.preTax || 0) + (p.roth || 0) + (n === 1 ? (p.taxable || 0) : 0);
    const maxDefPct = p.income > 0 ? Math.min(100, Math.floor((cap * 10000) / p.income + 1e-9) / 100) : 0;
    const matchRate = p.matchRate ?? 100;
    const reqDefPct = p.matchPct > 0 ? Math.round((p.matchPct / (matchRate / 100)) * 10) / 10 : 0;
    const capturedPct = Math.min(p.matchPct, Math.round(shownDef * (matchRate / 100) * 100) / 100);
    const empMaxYr = (p.matchPct / 100) * p.income;
    const effDefAnnual = Math.min(defAnnual, cap);
    const empActualYr = p.matchMode === "auto" ? empMaxYr : Math.min(effDefAnnual * (matchRate / 100), empMaxYr);
    // The most match the IRS deferral limit can ever earn (e.g. 50% of $25,500), so advice never asks for more.
    const maxMatchYr = Math.min(empMaxYr, cap * (matchRate / 100));
    const matchLimited = p.matchMode !== "auto" && p.matchPct > 0 && empMaxYr > maxMatchYr + 0.5;
    const needDefPct = matchLimited ? maxDefPct : reqDefPct;
    const needsMore = !lockedOn && p.matchMode !== "auto" && p.matchPct > 0 && shownDef < needDefPct - 0.005;
    const matchCappedByLimit = matchLimited && empActualYr < empMaxYr - 0.5;
    // Early-withdrawal penalties across the plan, in future dollars (household total).
    const penaltyTotal = (res.rows || []).reduce((s, r) => s + (r.penalty || 0), 0);
    const needAmt = need ? `${fmt(need.monthly)}/mo (${Math.round(need.pctPay)}% of pay)` : "";
    const needTxt = need === undefined ? `finding the saving for an ${BAR_PCT}% chance…`
      : need === null ? `Saving alone can’t reach an ${BAR_PCT}% chance. Try retiring later or spending less`
        : need.monthly === 0 ? `already at ${BAR_PCT}%+ with no new saving`
          : lockedOn ? `✓ locked at ${fmt(need.monthly)}/mo · ${Math.round(need.pctPay)}% of pay (hits ${BAR_PCT}% chance)` : `lock to the saving for an ${BAR_PCT}% chance · ${needAmt}`;
    return (
      <div key={i} style={n === 2
        ? { marginTop: 18, border: `1px solid ${C.panelEdge}`, borderRadius: 14, padding: "15px 16px 17px" }
        : { marginTop: 16, paddingTop: 18, borderTop: `1px solid ${C.panelEdge}` }}>
        {n === 2 && <SetupToggle id={`person-${i}`} label={who} summary={cardSummary} open={cardOpen} onToggle={toggleGroup(cardKey, cardOpen)} dot={col} ariaSuffix="person details" />}
        <Collapse open={cardOpen} id={`person-${i}`} onChangeCapture={n === 2 ? pinGroup(cardKey) : undefined} onClickCapture={n === 2 ? pinGroup(cardKey) : undefined}>
        {n === 2 && (
          <input type="text" value={p.name} maxLength={NAME_MAX} aria-label={`Person ${i + 1} name`} placeholder={i === 0 ? "Your name (optional)" : "Partner’s name (optional)"}
            onChange={(e) => setP(i, { name: e.target.value })}
            className="u-retirement-sections-PersonCard-4" />
        )}
        <Field who={who} label="Current age" value={p.age} onChange={(v) => setP(i, { age: v })} min={20} max={retiredNow ? 85 : 70} step={1} suffix=" yrs" accent={col} limits={[18, 85]} />
        {retiredNow ? (
          <div className="u-retirement-sections-PersonCard-5">
            <Seg label={`${who} — working or retired`} value="ret" accent={col} ink={C.ink} tint={C.neutralTint}
              onChange={() => setP(i, { retAge: p.age < 67 ? Math.max(67, p.age + 1) : Math.min(Math.max(80, p.age + 1), p.age + 1) })}
              options={[{ v: "work", l: "Still working" }, { v: "ret", l: "Already retired" }]} />
          </div>
        ) : (
          <button type="button" className="tap-ctrl already-retired-link" aria-label={`${who}: already retired`}
            onClick={() => { setP(i, { retAge: p.age }); setSsOpen((o) => ({ ...o, [ssKey]: true })); }}>Already retired? →</button>
        )}
        {!retiredNow && <Field who={who} label="Retire at" value={p.retAge} onChange={(v) => setP(i, { retAge: v })} min={Math.max(p.age + 1, 40)} max={Math.max(75, p.age + 1)} step={1} suffix=" yrs" accent={col} limits={[Math.max(p.age + 1, 40), Math.max(80, p.age + 1)]}
          warn={(v) => (v < 60 && v >= 55 ? "Before age 59½, only the eligible balance in your current employer’s 401(k) or 403(b) is modeled as exempt under the Rule of 55." : v < 55 ? "Under 55, pre-tax withdrawals carry a 10% penalty in this model, so it draws taxable and Roth money first." : null)} />}
        {(!retiredNow || p.ssMode === "est") && (
          <>
            <CurrencyInput who={who} label={retiredNow ? "Final salary" : "Salary today"} hint={retiredNow ? "only used to estimate Social Security" : "before tax, per year"} value={p.income} onChange={(v) => setP(i, { income: v })} base={250000} step={1000} accent={col} max={5000000} />
            {retiredNow && (
              <div className="u-retirement-sections-PersonCard-6">
                <button type="button" className="tap u-retirement-sections-PersonCard-7" onClick={() => { setP(i, { ssMode: "manual" }); setSsOpen((o) => ({ ...o, [ssKey]: true })); }}
                  >
                  Know your monthly Social Security check? Enter it instead →
                </button>
              </div>
            )}
          </>
        )}

        <div className="u-retirement-sections-PersonCard-8" />
        <SetupGroup id={`saved-balances-${i}`} label="Saved so far" summary={balTotal > 0 ? fmtK(balTotal) : "none set"} open={balOpen} onToggle={toggleGroup(balKey, balOpen)} onTouch={pinGroup(balKey)} ariaSuffix={who}>
          <CurrencyInput who={who} label="Pre-tax (401(k), traditional IRA)" value={p.preTax} onChange={(v) => setP(i, { preTax: v })} base={1000000} step={5000} accent={C.palette[3]} noSlider />
          {p.retAge >= 55 && p.retAge < 60 && <CurrencyInput who={who} label="Of that, eligible current-employer 401(k) / 403(b)" hint="Rule of 55 eligible balance, counted first; included above" value={Math.min(p.rule55 || 0, p.preTax)} onChange={(v) => setP(i, { rule55: v })} base={p.preTax || 100000} step={2500} accent={C.palette[3]} noSlider />}
          {p.retAge >= 55 && p.retAge < 60 && p.preTax > 0 && !(Math.min(p.rule55 || 0, p.preTax) > 0) && <div role="note" className="u-retirement-sections-PersonCard-rule55">Left at $0, pre-tax money you take before 59½ pays a 10% penalty{penaltyTotal > 0 ? `, about ${fmt(penaltyTotal)} in future dollars in this plan` : ""}. If some of it is in the 401(k) or 403(b) of the job you’re leaving, enter that amount above.</div>}
          <CurrencyInput who={who} label="Roth (Roth 401(k), Roth IRA)" value={p.roth} onChange={(v) => setP(i, { roth: v })} base={500000} step={2500} accent={C.palette[1]} noSlider />
          {n === 1 && <CurrencyInput who={who} label="Taxable (brokerage, savings)" value={p.taxable} onChange={(v) => setP(i, { taxable: v })} base={500000} step={2500} accent={C.steel} noSlider />}
        </SetupGroup>

        {!retiredNow && <>
        <div className="u-retirement-sections-PersonCard-8" />
        <SetupGroup id={`saving-${i}`} label="Saving from now" summary={`${fmt(defMo + shownOther)}/mo`} open={savOpen} onToggle={toggleGroup(savKey, savOpen)} onTouch={pinGroup(savKey)} ariaSuffix={who}>
        <Field who={who} label="401(k) / 403(b) contribution" value={shownDef} onChange={(v) => setP(i, { defPct: v })} min={0} max={40} step={1} suffix="% of pay" accent={col} limits={[0, 100]} disabled={lockedOn} decimal
          warn={() => (defAnnual > cap
            ? `That’s ${fmt(defAnnual)}/yr, which is over the ${fmt(cap)} 2027 limit for your age. The excess is still saved in a taxable account.`
            : needsMore
              ? (matchLimited
                ? `Contributing ${shownDef}% leaves part of your match unclaimed. Up to ${maxDefPct}% (the ${fmt(cap)} limit) earns the most you can: ${fmt(maxMatchYr)}/yr. If`
                : `Contributing ${shownDef}% only captures ${capturedPct}% of your ${p.matchPct}% match${matchRate !== 100 ? ` (needs ${reqDefPct}% deferral at ${matchRate}% match)` : ""}. If`) + ` your employer’s ${p.matchPct}% is automatic, switch it under More saving options.`
              : null)} />
        {p.income > 0 && defAnnual <= cap && (
          <div className="def-echo">
            <span>
              <strong className="u-retirement-sections-PersonCard-12">{fmt(defAnnual)}/yr</strong> ({fmt(defMo)}/mo) · {Math.min(100, Math.round((defAnnual / cap) * 100))}% of {fmt(cap)} limit
            </span>
            {!lockedOn && shownDef < maxDefPct && defAnnual < cap - 50 && cap <= p.income && (
              <button type="button" className="tap-inline def-max-btn" onClick={() => setP(i, { defPct: maxDefPct })}
                aria-label={`Max ${who === "You" ? "your" : `${who}’s`} 401(k) contribution to 2027 limit (${fmt(cap)})`}>
                Max
              </button>
            )}
          </div>
        )}
        {need === null
          ? <div className="u-retirement-sections-PersonCard-10">{needTxt}.</div>
          : (
            <>
              <LockRow on={lockedOn} color={pink(i)} need={need?.monthly ?? 0} onClick={() => setP(i, { lock: !p.lock })} disabled={(need?.monthly === 0 || need === undefined) && !p.lock} text={needTxt} />
              {lockedOn && shownOther > 0 && (
                <div className="u-retirement-sections-PersonCard-11">
                  Split: <span className="u-retirement-sections-PersonCard-12">{fmt(defMo)}/mo</span> in 401(k) ({shownDef}%) + <span className="u-retirement-sections-PersonCard-12">{fmt(shownOther)}/mo</span> in other saving.
                </div>
              )}
            </>
          )}
        {(() => {
          const moreSummary = [p.matchPct > 0 && `${p.matchPct}% ${p.matchMode === "auto" ? "auto" : matchRate !== 100 ? `match (${matchRate}%)` : "match"}`, p.rothShare > 0 && `${p.rothShare}% Roth`, shownOther > 0 && `${fmt(shownOther)}/mo other`].filter(Boolean).join(" · ") || "none set";
          return <SetupToggle nested id={`more-saving-${i}`} label="More saving options" summary={moreSummary} open={!!ssOpen[ssKey + "more"]} onToggle={() => setSsOpen((o) => ({ ...o, [ssKey + "more"]: !o[ssKey + "more"] }))} ariaSuffix={who} />;
        })()}
        <Collapse open={!!ssOpen[ssKey + "more"]} id={`more-saving-${i}`}>
        <label className="u-retirement-sections-PersonCard-15">
          <input type="checkbox" checked={!!p.saverMatchEligible} onChange={(e) => setP(i, { saverMatchEligible: e.target.checked })} aria-label={`${who} — Assume Saver’s Match eligibility`} />
          <span>Include 2027 Saver’s Match if eligible (18+, not a student or dependent; up to $1,000 for {who})</span>
        </label>
        <Field who={who} label="Employer contribution" value={p.matchPct} onChange={(v) => setP(i, { matchPct: v })} min={0} max={10} step={0.5} suffix="% of pay" accent={col} limits={[0, 30]} />
        {p.matchPct > 0 && (
          <div className="u-retirement-sections-PersonCard-16">
            <Seg label={`${who} — employer contribution type`} value={p.matchMode || "match"} onChange={(v) => setP(i, { matchMode: v })} accent={col} ink={C.ink} tint={C.neutralTint}
              options={[{ v: "match", l: "Match" }, { v: "auto", l: "Automatic" }]} />
            {p.matchMode !== "auto" && (
              <div style={{ marginTop: 8 }}>
                <div className="u-ui-3" style={{ marginBottom: 6 }}>Match rate</div>
                <Seg label={`${who} — employer match rate`} value={matchRate} onChange={(v) => setP(i, { matchRate: v })} accent={col} ink={C.ink} tint={C.neutralTint}
                  options={[{ v: 100, l: "100% (1:1)" }, { v: 50, l: "50%" }, { v: 25, l: "25%" }]} />
              </div>
            )}
            <div className="u-retirement-sections-PersonCard-17" style={{ color: needsMore ? C.goldInk : C.sub }}>
              {p.matchMode === "auto"
                ? `Non-elective: paid as a % of pay even if you contribute 0%${empMaxYr > 0 ? ` (+${fmt(empMaxYr)}/yr).` : "."}`
                : needsMore
                  ? (matchLimited
                    ? `Capped at your ${shownDef}% deferral (${fmt(empActualYr)}/yr) — up to ${maxDefPct}% (the ${fmt(cap)} limit) earns the most you can: ${fmt(maxMatchYr)}/yr.`
                    : `Capped at your ${shownDef}% deferral${empMaxYr > 0 ? ` (${fmt(empActualYr)}/yr of ${fmt(empMaxYr)}/yr)` : ""} — needs ${reqDefPct}%+ to get the full ${p.matchPct}%.`)
                  : matchRate === 100
                    ? `Matches your 401(k) deferral dollar-for-dollar up to this % of pay${empActualYr > 0 ? ` (+${fmt(empActualYr)}/yr${matchCappedByLimit ? `, capped by ${fmt(cap)} 401(k) limit` : ""}).` : "."}`
                    : `Matches ${matchRate}% of your 401(k) deferral up to ${reqDefPct}% of pay (max ${p.matchPct}%${empActualYr > 0 ? ` · +${fmt(empActualYr)}/yr${matchCappedByLimit ? `, capped by ${fmt(cap)} 401(k) limit` : ""}` : ""}).`}
            </div>
          </div>
        )}
        <Field who={who} label="Roth share of contribution" value={p.rothShare} onChange={(v) => setP(i, { rothShare: v })} min={0} max={100} step={10} suffix="%" accent={C.palette[1]} limits={[0, 100]} />
        <CurrencyInput who={who} label="Other saving, per month" hint="IRA or brokerage" value={shownOther} onChange={(v) => setP(i, { otherMo: v })} base={2000} step={25} accent={col} disabled={lockedOn} max={1000000} />
        {lockedOn && (
          <div className="u-retirement-sections-PersonCard-18">
            {shownOther > 0
              ? <>Locked overflow above your {fmt(defMo)}/mo 401(k) ({fmt(defMo)} + {fmt(shownOther)} = <strong className="u-retirement-sections-PersonCard-19">{fmt(need.monthly)}/mo</strong> total).</>
              : <>Locked at $0 because {fmt(need.monthly)}/mo fits inside your 401(k) limit.</>}
          </div>
        )}
        {shownOther > 0 && (
          <Seg label={`${who} — where other saving goes`} value={p.otherDest} onChange={(v) => setP(i, { otherDest: v })} accent={col} ink={C.ink} tint={C.neutralTint}
          options={[{ v: "roth", l: "Roth IRA" }, { v: "trad", l: "Trad. IRA" }, { v: "taxable", l: "Taxable" }]} />
        )}
        </Collapse>
        </SetupGroup>
        </>}

        <div className="u-retirement-sections-PersonCard-20" />
        <SetupToggle id={`ss-detail-${i}`} label="Social Security" summary={`${fmt(ssMonthly)}/mo · ${collecting ? "now" : res.ssStart[i]}`} note={p.pension > 0 ? `+ ${fmt(p.pension)} pension` : undefined} open={!!ssOpen[ssKey]} onToggle={() => setSsOpen((o) => ({ ...o, [ssKey]: !o[ssKey] }))} ariaSuffix={who} />
        <Collapse open={!!ssOpen[ssKey]} id={`ss-detail-${i}`} className="u-retirement-sections-PersonCard-25">
            <Seg label={`${who} — how to set Social Security`} value={p.ssMode} onChange={(v) => setP(i, { ssMode: v })} accent={col} ink={C.ink} tint={C.neutralTint}
              options={[{ v: "est", l: "Estimate from salary" }, { v: "manual", l: "I have my SSA figure" }]} />
            <div className="u-retirement-sections-PersonCard-26" />
            {p.ssMode === "manual"
              ? (collecting
                ? <CurrencyInput who={who} label="Your monthly check now" hint="total, incl. any spousal part" value={Math.round(p.ssPia * claimFactor(Math.min(70, Math.max(62, p.claimAge))))} onChange={(v) => setP(i, { ssPia: Math.min(12000, v / claimFactor(Math.min(70, Math.max(62, p.claimAge)))) })} base={6000} step={25} accent={col} max={Math.round(12000 * claimFactor(Math.min(70, Math.max(62, p.claimAge))))} />
                : <CurrencyInput who={who} label="Monthly benefit at age 67" hint="from ssa.gov, today’s $" value={p.ssPia} onChange={(v) => setP(i, { ssPia: Math.min(12000, v) })} base={5000} step={25} accent={col} max={12000} />)
              : <div className="u-retirement-sections-PersonCard-27">Estimated benefit at 67: <strong className="u-retirement-sections-PersonCard-19">{fmt(res.pia[i])}/mo</strong> in today’s $. It treats today’s pay as your career average, so it can run high. For your real figure, check <a href="https://www.ssa.gov/myaccount/" target="_blank" rel="noopener noreferrer" className="tap-inline" style={{ color: C.goldInk }}>ssa.gov</a>, then switch above to enter it.</div>}
            {p.ssMode === "est" && <Field who={who} label="Total years worked" value={p.ssYears} onChange={(v) => setP(i, { ssYears: v })} min={0} max={35} step={1} suffix="yrs" accent={col} limits={[0, 35]} />}
            {p.ssMode === "est" && <div className="u-retirement-sections-PersonCard-28">{retiredNow
              ? "Your whole career, in jobs that paid Social Security tax."
              : `Past and future years together: first job until you retire at ${p.retAge}, in jobs that pay Social Security tax.`} 35 is the most that counts. Fewer lowers the estimate.</div>}
            <Field who={who} label={collecting ? "Started Social Security at" : "Claim Social Security at"} value={p.claimAge} onChange={(v) => setP(i, { claimAge: v })} min={62} max={70} step={1} suffix=" yrs" accent={col} limits={[62, 70]} />
            <div className="u-retirement-sections-PersonCard-28">
              {collecting
                ? <>Already collecting since {res.ssStart[i]}: <strong className="u-retirement-sections-PersonCard-19">{fmt(ssMonthly)}/mo</strong> in today’s $ ({Math.round(claimFactor(res.ssStart[i]) * 100)}% of the age-67 amount), rising with inflation.</>
                : <>Starts at {res.ssStart[i]}{res.ssStart[i] !== p.claimAge ? (res.ssStart[i] < p.retAge ? " (earnings test ends at 67)" : " (not before you stop working)") : ""}: <strong className="u-retirement-sections-PersonCard-19">{fmt(ssMonthly)}/mo</strong> in today’s ${claimFactor(res.ssStart[i]) !== 1 ? <> ({Math.round(claimFactor(res.ssStart[i]) * 100)}% of the age-67 amount)</> : null}.{p.age >= 62 ? ` Already collecting? Set the age you started.` : ""}{BASE_YEAR - p.age < 1960 ? " Born before 1960, your full retirement age is under 67, so treat this as approximate." : ""}</>}
            </div>
            <CurrencyInput who={who} label="Pension, per month" hint="today’s $, optional" value={p.pension} onChange={(v) => setP(i, { pension: v })} base={5000} step={50} accent={col} max={100000} />
            {p.pension > 0 && (
              <>
                <Field who={who} label="Pension starts at" value={p.pensionAge} onChange={(v) => setP(i, { pensionAge: v })} min={50} max={75} step={1} suffix=" yrs" accent={col} limits={[50, 80]} />
                <label className="u-retirement-sections-PersonCard-29">
                  <input type="checkbox" checked={p.pensionCola} onChange={(e) => setP(i, { pensionCola: e.target.checked })} aria-label={`${who} — pension has cost-of-living increases`} /> Rises with inflation after it starts
                </label>
              </>
            )}
        </Collapse>
        </Collapse>
      </div>
    );
  }
