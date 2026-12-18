import { C, F, Field } from "../../ui.jsx";
import { Seg } from "../parts.jsx";

export function SurvivorPanelBody({ plan, pn, setPl }) {
  return (
    <>
                <div style={{ fontSize: 13, color: C.sub, fontFamily: F.sans, marginBottom: 14, lineHeight: 1.55, maxWidth: 620 }}>
                  By default, both of you live to the plan age. Turn this on to see what happens if one partner dies early: the survivor keeps the larger Social Security check (the smaller one stops), files taxes as single instead of married, household spending adjusts, and taxable brokerage accounts can receive a cost-basis step-up at death. A deceased spouse’s pension stops unless you set a continuing share below. Survivor Social Security can start at 60 (permanently reduced) or in full at 67.
                </div>
                <div style={{ maxWidth: 420, marginBottom: 12 }}>
                  <Seg label="Who dies first in the test" value={plan.stress ? plan.stress.who : -1}
                    onChange={(v) => setPl({ stress: v < 0 ? null : { who: v, age: Math.max(plan.people[v].age, plan.stress?.age ?? Math.min(100, Math.max(plan.people[v].age + 1, 75))) } })}
                    options={[{ v: -1, l: "Off" }, { v: 0, l: pn(0) }, { v: 1, l: pn(1) }]} />
                </div>
                {plan.stress && (
                  <>
                    <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))", gap: "0 32px" }}>
                      <Field label={`Age at death (${pn(plan.stress.who)})`} value={plan.stress.age} onChange={(v) => setPl({ stress: { ...plan.stress, age: Math.round(v) } })} min={Math.max(55, plan.people[plan.stress.who].age)} max={95} step={1} accent={C.rose} limits={[Math.max(50, plan.people[plan.stress.who].age), 100]} />
                      <Field label="Spending after a death" value={plan.survivorSpend} onChange={(v) => setPl({ survivorSpend: v })} min={50} max={100} step={5} suffix="% of before" accent={C.jade} limits={[40, 100]} />
                      {plan.people.slice(0, 2).some((p) => p.pension > 0) && <Field label="Pension that continues to the survivor" value={plan.pensionSurv || 0} onChange={(v) => setPl({ pensionSurv: Math.round(v) })} min={0} max={100} step={25} suffix="% (0 = stops)" accent={C.steel} limits={[0, 100]} />}
                    </div>
                    <div style={{ marginTop: 4, maxWidth: 500 }}>
                      <div style={{ fontSize: 12.5, color: C.sub, fontFamily: F.sans, marginBottom: 6 }}>Taxable brokerage basis step-up at death</div>
                      <Seg label="Taxable brokerage basis step-up at death" value={plan.basisStepUp || "common"}
                        onChange={(v) => setPl({ basisStepUp: v })}
                        accent={C.steel} ink={C.ink} tint={C.neutralTint}
                        options={[{ v: "common", l: "Common law" }, { v: "community", l: "Community prop." }, { v: "none", l: "None (0%)" }]} />
                      <div style={{ fontSize: 12, color: C.sub, fontFamily: F.sans, marginTop: 6, lineHeight: 1.5 }}>
                        {plan.basisStepUp === "community"
                          ? "All joint and community brokerage accounts get a 100% step-up in cost basis at death, erasing unrealized gains (AZ, CA, ID, LA, NV, NM, TX, WA, and WI)."
                          : plan.basisStepUp === "none"
                            ? "No basis step-up at death. Unrealized gains keep their original cost basis as a conservative estimate."
                            : "Joint brokerage accounts get a 50% step-up in cost basis at death, the deceased’s individual brokerage gets 100%, and the survivor’s individual brokerage stays unchanged (41 states and DC)."}
                      </div>
                    </div>
                  </>
                )}
              </>
  );
}
