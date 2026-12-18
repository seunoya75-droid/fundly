import { Seg } from "../parts.jsx";
import { C, F, fmt } from "../../ui.jsx";

export function YearTablePanelBody({ dfl, fr, n, real, retired, rows, setTableEnd, setTableYears, tableEnd, tableYears }) {
  return (
    <>
              {retired && fr.t > 0 && (
                <div style={{ maxWidth: 360, marginBottom: 12 }}>
                  <Seg label="Years shown" value={tableYears} onChange={setTableYears}
                    options={[{ v: "ret", l: `Retirement (${fr.age}–${rows[rows.length - 1].age})` }, { v: "all", l: "All years" }]} />
                </div>
              )}
              <div style={{ position: "relative" }}>
              <div id="yby" tabIndex={0} role="region" aria-label="Year-by-year projection table" onScroll={(e) => { const el = e.currentTarget; setTableEnd(el.scrollTop + el.clientHeight >= el.scrollHeight - 4); }}
                style={{ overflow: "auto", maxHeight: 420, border: `1px solid ${C.panelEdge}`, borderRadius: 8 }}>
                <table style={{ width: "100%", borderCollapse: "collapse", fontFamily: F.sans, fontSize: 12.5 }}>
                  <thead><tr>{[n === 2 ? "Ages" : "Age", "Year", "Balance", "Saved", "Soc. Sec.", "Pension", "From savings", "Tax", "Lifestyle + healthcare"].map((h, k) => (
                    <th key={h} style={{ position: "sticky", top: 0, background: C.panel, textAlign: k > 1 ? "right" : "left", fontWeight: 600, fontSize: 12, color: C.sub, padding: "8px 10px", borderBottom: `1px solid ${C.panelEdge}`, whiteSpace: "nowrap" }}>{h}</th>))}</tr></thead>
                  <tbody>{rows.filter((r) => tableYears === "all" || !retired || r.t >= fr.t).map((r) => {
                    const d = dfl(r.t), td = { padding: "7px 10px", textAlign: "right", fontFamily: F.mono, fontVariantNumeric: "tabular-nums", borderBottom: `1px solid ${C.panelEdge}`, whiteSpace: "nowrap", color: C.ink };
                    const sv = (r.contribPre || 0) + (r.contribRoth || 0) + (r.contribTaxable || 0) + (r.employer || 0) + (r.saverMatch || 0);
                    const wd = (r.wP || 0) + (r.wR || 0) + (r.wX || 0);
                    const z = (v) => (v > 0.5 ? fmt(v * d) : "—");
                    return (
                      <tr key={r.t} style={{ background: r.t === fr.t && retired ? C.goldTint : "transparent" }}>
                        <td style={{ ...td, textAlign: "left", fontFamily: F.sans, fontWeight: r.t === fr.t ? 700 : 500 }}>{n === 2 ? `${r.age} / ${r.age2}` : r.age}{r.t === fr.t && retired ? " · retire" : ""}</td>
                        <td style={{ ...td, textAlign: "left", color: C.sub }}>{r.year}</td>
                        <td style={{ ...td, fontWeight: 600 }}>{fmt(r.total * d)}</td><td style={td}>{z(sv)}</td><td style={td}>{z(r.ss || 0)}</td>
                        <td style={td}>{z(r.pension || 0)}</td><td style={td}>{z(wd)}</td><td style={td}>{z(r.tax || 0)}</td><td style={td}>{z(r.need || 0)}</td>
                      </tr>
                    );
                  })}</tbody>
                </table>
              </div>
              {/* A soft fade says "there's more below" until the table is scrolled to the end. */}
              {!tableEnd && <div aria-hidden="true" style={{ position: "absolute", left: 1, right: 1, bottom: 1, height: 36, borderRadius: "0 0 8px 8px", background: `linear-gradient(to bottom, transparent, ${C.panel})`, pointerEvents: "none" }} />}
              </div>
              <div style={{ fontSize: 12, color: C.sub, fontFamily: F.sans, marginTop: 8 }}>Balance is at the start of each year, and the other columns are that year’s totals in {real ? "today’s" : "future"} dollars. “Saved” includes employer contributions and any estimated Saver’s Match. Before anyone retires, “Tax” is estimated federal and state income tax on pay (excluding FICA), shown for reference and not drawn from savings.</div>
            </>
  );
}
