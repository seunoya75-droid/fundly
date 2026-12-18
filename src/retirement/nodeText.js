// Plain text of a React node (for the print report, which can't show JSX built for the screen).
export function nodeText(n) {
  if (n == null || typeof n === "boolean") return "";
  if (typeof n === "string" || typeof n === "number") return String(n);
  if (Array.isArray(n)) return n.map(nodeText).join("");
  if (typeof n.props?.className === "string" && /\bno-print\b/.test(n.props.className)) return "";
  return nodeText(n.props?.children);
}
