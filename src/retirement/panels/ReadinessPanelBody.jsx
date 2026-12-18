import { C, F } from "../../ui.jsx";
import { Check } from "../parts.jsx";

export function ReadinessPanelBody({ checks }) {
  return (
    <>
              <div className="u-retirement-panels-ReadinessPanelBody-1">Rules of thumb from Fidelity’s guidelines, meant as a quick sanity check rather than a verdict.</div>
              {checks.map((c) => <Check key={c.label} {...c} />)}
            </>
  );
}
