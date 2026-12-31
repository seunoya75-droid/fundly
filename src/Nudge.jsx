// One quiet, dismissible line under a planner's hero. Shared by both planners, so it must not import either engine.
import { useState } from "react";
import { fmt, scrollBehavior } from "./ui.jsx";

const KEY = "fundly-nudge";

const read = () => { try { return JSON.parse(sessionStorage.getItem(KEY) || "{}") || {}; } catch { return {}; } };

export function useDismissed() {
  const [gone, setGone] = useState(read);
  return [gone, (kind) => setGone((g) => {
    const next = { ...g, [kind]: 1 };
    try { sessionStorage.setItem(KEY, JSON.stringify(next)); } catch { /* ignore */ }
    return next;
  })];
}

// Scroll to a Setup row once it has opened, and put focus there.
export function goToInput(target) {
  setTimeout(() => {
    const el = document.querySelector(target);
    if (!el) return;
    el.scrollIntoView({ behavior: scrollBehavior(), block: "center" });
    (el.matches("input, button") ? el : el.querySelector("input, select, button"))?.focus({ preventScroll: true });
  }, 220); // after the row's opening animation
}

export function Nudge({ nudge, onDismiss, className }) {
  if (!nudge) return null;
  return (
    <div className={`no-print ret-nudge${className ? " " + className : ""}`}>
      <p>
        {nudge.kind === "examples" ? (
          <>Still to check:{" "}
            {nudge.groups.map((g, k) => (
              <span key={g.target + g.label}>{k > 0 && " · "}<button type="button" className="tap-inline ret-nudge-link" onClick={g.go}>{g.label}</button></span>
            ))}
          </>
        ) : (
          <>The “{nudge.name}” withdrawal order could save <strong>{fmt(nudge.save)}</strong> in tax over retirement.{" "}
            <button type="button" className="tap-inline ret-nudge-link" onClick={nudge.go}>Compare</button>
          </>
        )}
      </p>
      <button type="button" className="tap-inline ret-nudge-x" aria-label="Dismiss this tip" onClick={(e) => {
        // The button goes away, so hand the focus to the card it sat in.
        const card = e.currentTarget.closest(".panel-card");
        if (card) { card.tabIndex = -1; card.focus({ preventScroll: true }); }
        onDismiss(nudge.dismissAs || nudge.kind);
      }}>×</button>
    </div>
  );
}
