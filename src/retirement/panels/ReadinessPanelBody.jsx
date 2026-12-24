import { Check } from "../parts.jsx";

export function ReadinessPanelBody({ checks }) {
  return (
    <>
              <div className="u-retirement-panels-ReadinessPanelBody-1">Rules of thumb from Fidelity, for comparison only. The chance your money lasts is worked out from your own numbers.</div>
              {checks.map((c) => <Check key={c.label} {...c} />)}
            </>
  );
}
