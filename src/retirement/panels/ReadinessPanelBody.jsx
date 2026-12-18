import { C, F } from "../../ui.jsx";
import { Check } from "../parts.jsx";

export function ReadinessPanelBody({ checks }) {
  return (
    <>
              <div style={{ fontFamily: F.sans, fontSize: 12, color: C.sub, marginBottom: 6 }}>Rules of thumb from Fidelity’s guidelines, meant as a quick sanity check rather than a verdict.</div>
              {checks.map((c) => <Check key={c.label} {...c} />)}
            </>
  );
}
