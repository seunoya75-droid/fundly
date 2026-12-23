import { useEffect, useState } from "react";

// True on phone-width screens; used where layout order (not just styling) differs.
export function useNarrow(query = "(max-width: 600px)") {
  const [narrow, setNarrow] = useState(() => !!window.matchMedia?.(query).matches);
  useEffect(() => {
    const m = window.matchMedia?.(query);
    if (!m) return;
    const update = () => setNarrow(m.matches);
    update();
    m.addEventListener?.("change", update);
    return () => m.removeEventListener?.("change", update);
  }, [query]);
  return narrow;
}
