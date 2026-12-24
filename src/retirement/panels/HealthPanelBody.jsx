import { C, CurrencyInput, Field, fmt } from "../../ui.jsx";

export function HealthPanelBody({ dfl, plan, real, rows, setPl }) {
  return (
    <>
              <div className="u-retirement-panels-HealthPanelBody-1">
                <CurrencyInput label="Before Medicare (under 65)" hint="per person, per year, today’s $" value={plan.healthPre} onChange={(v) => setPl({ healthPre: v })} base={30000} step={250} accent={C.rose} max={1000000} />
                <CurrencyInput label="On Medicare (65 and over)" hint="per person, per year, today’s $" value={plan.healthMed} onChange={(v) => setPl({ healthMed: v })} base={20000} step={250} accent={C.rose} max={1000000} />
              </div>
              <div className="u-retirement-panels-HealthPanelBody-2">
                <Field label="Extra healthcare inflation" value={plan.healthPremium} onChange={(v) => setPl({ healthPremium: v })} min={0} max={5} step={0.5} suffix="% / yr above general" accent={C.rose} limits={[0, 10]} />
              </div>
              <div className="u-retirement-panels-HealthPanelBody-3">
                Counts once a person retires, including Medicare surcharges (IRMAA) at high income. Part B alone is about $209/mo in 2027, before Part D and out-of-pocket costs. Fidelity’s lifetime estimate for a 65-year-old is about $172,500 ($345,000 a couple) over retirement (Fidelity, 2025), excluding long-term care. The surcharge is an estimate: Medicare sets it from your tax return two years earlier. Your plan spends {fmt((rows.reduce((a, r) => a + (r.health || 0) * dfl(r.t), 0)))} {real ? "in today’s dollars" : "in future dollars"}.
              </div>
            </>
  );
}
