// Shared by both planners so the example-plan copy cannot drift. The pill carries the label; the longer
// sentence lives in its tooltip on desktop and as one short line on phones.
export const EXAMPLE_TIP = "Sample numbers loaded. Edit any input to model your own plan.";
export function ExamplePlanNote({ wrapClass, pillClass, shortClass }) {
  return (
    <div className={`no-print ${wrapClass}`}>
      <span className={pillClass} title={EXAMPLE_TIP}>Example plan</span>
      <span className={`show-narrow ${shortClass}`}>Edit any input to use your own.</span>
    </div>
  );
}
