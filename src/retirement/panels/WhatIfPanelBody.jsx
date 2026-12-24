import { fmt } from "../../ui.jsx";
import { ODDS_BAR, isRetiredNow, ownMonthly } from "../../retireEngine.js";
import React from "react";
import { WhatRow } from "../parts.jsx";

export function WhatIfPanelBody({ applyWithUndo, cap1, dplan, earliestAll, eff, lensSpend, mcSims, n, needs, nm, people, poss, setP, setPl, solversPending, spend85, succ, succLabel, target, youI }) {
  return (
    <>
              <div className="u-retirement-panels-WhatIfPanelBody-1">
                Each answer changes one thing and keeps the rest of your plan, checked against the same {mcSims} simulated markets. {succ != null && succ >= ODDS_BAR ? `Your plan is already at ${succLabel}.` : null}
              </div>
              {people.map((p, k) => (isRetiredNow(p) ? null : (
                <React.Fragment key={k}>
                  {(() => {
                    const nd = needs[k], have = ownMonthly(dplan.people[k]);
                    const lockedK = dplan.people[k].lock && nd != null;
                    const canApply = !solversPending && nd != null && !dplan.people[k].lock && !(succ != null && succ >= ODDS_BAR) && nd.monthly > have + 5;
                    return (
                      <WhatRow label={n === 2 ? `${cap1(poss(k))} saving needed` : "Saving needed"} pending={nd === undefined}
                        value={nd == null ? "—" : `${fmt(nd.monthly)}/mo`}
                        note={nd == null ? (nd === null ? "saving alone can’t get there" : "")
                          : nd.monthly === 0 ? "already there with no new saving"
                            : `${Math.round(nd.pctPay)}% of pay · ${lockedK ? "locked in" : `now ${fmt(have)}/mo, without the match`}${nd.otherMo > 0 ? ` · ${fmt((nd.defPct / 100 / 12) * dplan.people[k].income)}/mo 401(k) + ${fmt(nd.otherMo)}/mo other` : ""}`}
                        onApply={canApply ? () => applyWithUndo(`Saving set to ${fmt(nd.monthly)}/mo.`, () => setP(k, { defPct: nd.defPct, otherMo: nd.otherMo, lock: false })) : null}
                        applyLabel={`Apply: save ${fmt(nd?.monthly || 0)} a month (${poss(k)} 401(k) ${nd?.defPct}%, other saving ${fmt(nd?.otherMo || 0)})`} />
                    );
                  })()}
                  <WhatRow label={`${n === 2 ? (youI(k) ? "You retire" : `${nm(k)} retires`) : "Retire"} at`} pending={earliestAll[k] === undefined}
                    value={earliestAll[k] == null ? `not by ${n === 2 && eff.stress && eff.stress.who === k ? Math.min(75, eff.stress.age) : 75}` : `age ${earliestAll[k]}`}
                    note={earliestAll[k] == null ? "even with more years of saving" : earliestAll[k] === p.retAge ? "matches your plan" : earliestAll[k] < p.retAge ? `${p.retAge - earliestAll[k]} yr${p.retAge - earliestAll[k] === 1 ? "" : "s"} earlier than planned` : `${earliestAll[k] - p.retAge} yr${earliestAll[k] - p.retAge === 1 ? "" : "s"} later than planned`}
                    onApply={!solversPending && earliestAll[k] != null && earliestAll[k] !== p.retAge && earliestAll[k] > p.age ? () => applyWithUndo(`Retirement age set to ${earliestAll[k]}.`, () => setP(k, { retAge: earliestAll[k] })) : null}
                    applyLabel={`Apply: set ${poss(k)} retirement age to ${earliestAll[k]}`} />
                </React.Fragment>
              )))}
              <WhatRow label="Lifestyle spending" pending={spend85 === undefined}
                value={spend85 == null ? "—" : spend85 === 0 ? "not reachable" : `${fmt(lensSpend(spend85))}/yr`}
                note={spend85 === 0 ? "healthcare and taxes alone exceed what the savings support" : succ != null && succ >= ODDS_BAR ? `your ${fmt(lensSpend(target))} already gets there` : `you plan ${fmt(lensSpend(target))}`}
                onApply={!solversPending && spend85 > 0 && succ != null && succ < ODDS_BAR && spend85 < target ? () => applyWithUndo(`Lifestyle spending set to ${fmt(lensSpend(spend85))}/yr.`, () => setPl({ spend: spend85 })) : null}
                applyLabel={spend85 > 0 ? `Apply: set lifestyle spending to ${fmt(lensSpend(spend85))} a year` : undefined} />
            </>
  );
}
