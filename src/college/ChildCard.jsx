import { C, F, Row, fmt } from "../ui.jsx";

export function ChildCard({ name, color, textColor = color, age, end, goal, lossLabel = "Market loss" }) {
  const years = 18 - age;
  const share = end.balance ? (end.interest / end.balance) * 100 : 0;
  const goalPct = goal > 0 ? Math.min(100, (end.balance / goal) * 100) : 0;
  // Small tolerance so a fund locked/tuned to its goal reads as reached despite rounding.
  const metGoal = goal > 0 && end.balance >= goal - Math.max(1, goal * 0.001);
  const gap = Math.max(0, goal - end.balance);
  return (
    <div className="panel-card" style={{ flex: 1, minWidth: 240, background: C.panel, border: `1px solid ${C.panelEdge}`, borderRadius: 14, padding: 22, borderTop: `3px solid ${color}` }}>
      <div style={{ fontFamily: F.serif, fontSize: 18, color: textColor, marginBottom: 4 }}>{name}</div>
      <div style={{ fontSize: 12.5, color: C.sub, fontFamily: F.sans, marginBottom: 16 }}>
        {years > 0 ? `${years} year${years === 1 ? "" : "s"} of growth left` : "already 18"}
      </div>
      <Row label="Balance at 18" value={fmt(end.balance)} bold color={C.ink} />
      <Row label="You contributed" value={fmt(end.principal)} color={C.sub} />
      {end.interest >= 0
        ? <Row label="Compound growth" value={`${fmt(end.interest)} · ${share.toFixed(0)}%`} color={textColor} />
        : <Row label={lossLabel} value={fmt(-end.interest)} color={C.roseInk} />}
      {goal > 0 && (
        <div style={{ marginTop: 16, paddingTop: 14, borderTop: `1px solid ${C.panelEdge}` }}>
          <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12.5, fontFamily: F.sans, marginBottom: 8 }}>
            <span style={{ color: C.sub }}>Goal progress</span>
            <span style={{ color: metGoal ? C.jadeInk : textColor, fontFamily: F.mono, fontWeight: 600 }}>
              {metGoal ? "✓ goal reached" : `${Math.min(99, Math.floor(goalPct))}% there`}
            </span>
          </div>
          <div style={{ height: 6, background: C.bg, borderRadius: 99, overflow: "hidden" }}>
            <div style={{ width: `${goalPct}%`, height: "100%", background: metGoal ? C.jade : color, transition: "width .3s" }} />
          </div>
          {!metGoal && (
            <div style={{ fontSize: 12, color: C.sub, fontFamily: F.sans, marginTop: 6 }}>
              {fmt(gap)} to go toward the {fmt(goal)} goal
            </div>
          )}
        </div>
      )}
    </div>
  );
}
