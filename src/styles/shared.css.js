// Static styles moved out of inline style={{}} props (one rule per distinct style, grouped by source module).
// Theme tokens (C, F) are interpolated at render time so light/dark still work.
export function sharedCss(C, F) {
  return `
/* App.jsx */
.u-App-1{max-width:1180px;margin:0 auto}
.u-App-2{font-family:${F.sans};font-size:15px;color:${C.ink};padding:32px 0;line-height:1.6}
.u-App-3{background:${C.goldInk};color:${C.bg};border:none;border-radius:8px;padding:9px 16px;cursor:pointer;font-family:${F.sans};font-size:13px;font-weight:600}
.u-App-4{background:none;color:${C.ink};border:1px solid ${C.controlEdge};border-radius:8px;padding:8px 15px;cursor:pointer;font-family:${F.sans};font-size:13px;font-weight:600}
.u-App-5{display:inline-flex;gap:3px;padding:3px;border-radius:8px;background:${C.goalTrack};border:1px solid ${C.controlEdge}}
.u-App-6{min-height:100vh;background:${C.bg};color:${C.ink};font-family:${F.sans};padding:clamp(16px,2.8vw,32px) clamp(20px,4vw,52px) clamp(28px,4vw,52px);background-image:${C.glow};transition:background-color .25s ease, color .25s ease}
.u-App-7{max-width:1180px;margin:0 auto 14px;padding:10px 14px;border-radius:14px;background:${C.panel};border:1px solid ${C.panelEdge};display:flex;align-items:center;justify-content:space-between;gap:10px 14px;flex-wrap:wrap;font-family:${F.sans};font-size:12.5px;color:${C.sub};line-height:1.45}
.u-App-8{flex:1 1 280px}
.u-App-9{color:${C.ink}}
.u-App-10{display:inline-flex;align-items:center;gap:12px;flex-shrink:0}
.u-App-11{background:${C.goldInk};border:1px solid ${C.goldInk};color:${C.bg};border-radius:8px;cursor:pointer;font-family:${F.sans};font-size:12.5px;font-weight:600;padding:6px 12px;white-space:nowrap}
.u-App-12{background:transparent;border:none;color:${C.sub};cursor:pointer;font-family:${F.sans};font-size:12.5px;font-weight:500;padding:0;white-space:nowrap;text-decoration:underline}
.u-App-13{color:${C.sub};font-family:${F.sans};font-size:14px;padding:40px 0}

/* ui.jsx */
.u-ui-1{margin-bottom:20px}
.u-ui-2{display:flex;justify-content:space-between;align-items:baseline;gap:8px;margin-bottom:8px}
.u-ui-3{font-size:13px;font-weight:500;color:${C.ink};font-family:${F.sans}}
.u-ui-4{font-size:12px;color:${C.sub};font-family:${F.sans};font-style:italic;text-align:right}
.u-ui-5{font-family:${F.mono};font-size:15px;color:${C.ink};font-variant-numeric:tabular-nums;white-space:nowrap}
.u-ui-6{font-family:${F.mono};font-size:15px;color:${C.ink};font-variant-numeric:tabular-nums}
.u-ui-7{width:100%}
.u-ui-8{font-size:12px;color:${C.warnInk};font-family:${F.sans};margin-top:6px;line-height:1.45}
.u-ui-9{margin-bottom:8px;display:flex;justify-content:space-between;align-items:baseline;gap:8px}
.u-ui-10{font-size:12px;color:${C.sub};font-family:${F.sans};font-style:italic}
.u-ui-11{display:flex;align-items:center;background:${C.bg};border:1px solid ${C.controlEdge};border-radius:8px;padding:0 12px;cursor:text}
.u-ui-11:focus-within{outline:2px solid ${C.goldInk};outline-offset:2px}
.u-ui-12{color:${C.sub};font-family:${F.mono};font-size:15px;margin-right:4px}
.u-ui-13{flex:1;min-width:0;padding:10px 0;background:transparent;border:none;outline:none;color:${C.ink};font-family:${F.mono};font-size:15px;font-variant-numeric:tabular-nums}
.u-ui-14{width:100%;margin-top:10px}
.u-ui-15{margin-top:-4px;margin-bottom:4px;width:100%;display:flex;align-items:center;gap:8px;background:transparent;border:none;font-family:${F.sans};font-size:12.5px;padding:4px 0;text-align:left}
.u-ui-16{position:relative}
.u-ui-17{position:absolute;right:0;top:calc(100% + 6px);background:${C.panel};border:1px solid ${C.controlEdge};border-radius:14px;padding:6px;width:286px;max-width:calc(100vw - 24px);z-index:45;box-shadow:${C.menuShadow}}
.u-ui-18{display:block;font-size:13.5px;font-weight:600}
.u-ui-19{display:block;font-size:12px;color:${C.sub};margin-top:2px;line-height:1.35}
.u-ui-20{margin:4px 6px 2px;padding:7px 6px 2px;border-top:1px solid ${C.panelEdge};font-size:12px;color:${C.sub};line-height:1.4}
.u-ui-21{color:${C.sub};flex-shrink:0;transition:transform .2s}
.u-ui-22{font-size:13px}
.u-ui-23{font-size:12px;font-weight:400}
.u-ui-24{display:inline-grid;grid-template-columns:repeat(2, minmax(0, 1fr));width:208px;box-sizing:border-box;gap:2px;background:${C.bg};border:1px solid ${C.controlEdge};border-radius:8px;padding:3px}
.u-ui-25{margin:0 0 8px;line-height:inherit;padding-left:2px;font-family:${F.sans};font-size:13px;letter-spacing:0;color:${C.sub};font-weight:600}
.u-ui-26{margin-top:5px;font-family:${F.sans};font-size:12.5px;color:${C.sub};line-height:1.4}
.u-ui-27{display:flex;align-items:center;justify-content:space-between;gap:8px 12px;padding:8px 10px 6px;flex-wrap:wrap}
.u-ui-28{font-family:${F.sans};font-size:12px;color:${C.sub};text-transform:uppercase;letter-spacing:.06em}
.u-ui-29{display:inline-flex;align-items:center;gap:3px;background:${C.bg};border:1px solid ${C.controlEdge};border-radius:8px;padding:3px;flex-wrap:wrap}
.u-ui-30{width:8px;height:8px;border-radius:50%;flex-shrink:0}
.u-ui-31{display:flex;align-items:baseline;gap:7px;min-width:0}
.u-ui-32{width:8px;height:8px;border-radius:2px;flex-shrink:0;align-self:center}
.u-ui-33{color:${C.sub};font-size:12px;font-family:${F.sans}}
.u-ui-34{font-family:${F.mono};font-variant-numeric:tabular-nums}
.u-ui-35{flex:1;min-width:240px;background:${C.panel};border:1px solid ${C.panelEdge};border-radius:14px;padding:24px 24px 26px}
.u-ui-36{display:flex;align-items:center;gap:12px;margin-bottom:14px}
.u-ui-37{font-family:${F.serif};font-size:18px;color:${C.ink}}
.u-ui-38{margin:0;font-size:14px;color:${C.sub};line-height:1.6}
.u-ui-39{font-family:${F.serif};font-size:16px;font-weight:400;margin:0 0 16px}
.u-ui-40{display:flex;align-items:center;gap:8px;color:${C.sub}}
.u-ui-41{width:14px;height:3px;border-radius:2px}
.u-ui-42{display:flex;justify-content:space-between;padding:7px 0;border-bottom:1px solid ${C.panelEdge}}
.u-ui-43{font-size:13px;color:${C.sub};font-family:${F.sans}}
.u-ui-44{font-family:${F.mono};font-size:14px;font-variant-numeric:tabular-nums}
.u-ui-45{display:flex;align-items:center;gap:14px;margin-bottom:24px}
.u-ui-46{color:${C.goldInk};font-weight:600;font-family:${F.mono};font-size:13px;text-decoration:none;white-space:nowrap}
.u-ui-47{width:1px;height:18px;background:${C.panelEdge};flex-shrink:0}
.u-ui-48{margin-left:auto;display:flex;align-items:center;gap:20px;font-family:${F.sans};font-size:13px;flex-wrap:nowrap}
.u-ui-49{color:${C.sub};text-decoration:none;white-space:nowrap}
.u-ui-50{display:flex;align-items:center;justify-content:center;width:36px;height:36px;border-radius:8px;border:1px solid ${C.controlEdge};background:${C.panel};color:${C.ink};cursor:pointer;flex-shrink:0;box-shadow:0 1px 2px rgba(0,0,0,.05);transition:background .15s, border-color .15s, color .15s}
.u-ui-51{margin:0 0 18px;max-width:640px;padding:10px 14px;border-radius:14px;border:1px solid ${C.warn};background:${C.goldTint};font-family:${F.sans};font-size:13px;color:${C.ink};line-height:1.5}
.chart-tip{background:${C.tipBg};border:1px solid ${C.panelEdge};border-radius:10px;padding:10px 14px;font-family:${F.sans};font-size:13px;box-shadow:${C.tipShadow}}
.chart-tip-head{color:${C.sub};margin-bottom:6px;font-size:12px}
.chart-tip-row{margin-top:2px;font-family:${F.mono};font-variant-numeric:tabular-nums;color:${C.ink};display:flex;gap:8px;align-items:baseline}
.chart-tip-swatch{width:8px;height:8px;border-radius:2px;flex-shrink:0;align-self:center}
.chart-tip-name{color:${C.sub};font-family:${F.sans}}
.chart-tip-val{margin-left:auto;padding-left:12px}
.chart-tip-total{margin-top:6px;padding-top:6px;border-top:1px solid ${C.panelEdge};font-family:${F.mono};font-variant-numeric:tabular-nums;color:${C.ink};display:flex;justify-content:space-between;gap:12px}
.chart-tip-sub{margin-top:3px;font-family:${F.mono};font-variant-numeric:tabular-nums;color:${C.sub};font-size:12px;display:flex;justify-content:space-between;gap:12px}
.scrub-badge{display:inline-flex;align-items:center;gap:6px;margin-left:8px;padding:1px 8px;border-radius:999px;background:${C.goldTint};border:1px solid ${C.gold};color:${C.goldInk};font-family:${F.sans};font-size:12px;font-weight:600;vertical-align:baseline}
.scrub-readout{margin:6px 6px 0;padding:7px 10px;border-radius:8px;background:${C.bg};border:1px solid ${C.panelEdge};font-family:${F.sans};font-size:12.5px;color:${C.ink};display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap}
.scrub-reset{background:transparent;border:none;color:${C.goldInk};cursor:pointer;font-family:${F.sans};font-size:12px;font-weight:600;text-decoration:underline;padding:0;white-space:nowrap}
.undo-toast{position:fixed;left:50%;bottom:20px;transform:translateX(-50%);z-index:60;box-sizing:border-box;display:flex;align-items:center;justify-content:center;gap:8px 12px;flex-wrap:wrap;padding:10px 14px;border-radius:10px;background:${C.panel};border:1px solid ${C.controlEdge};box-shadow:${C.menuShadow};font-family:${F.sans};font-size:13px;color:${C.ink};max-width:calc(100vw - 24px)}
.undo-toast-msg{line-height:1.35}
.undo-toast-btn{background:${C.goldTint};border:1px solid ${C.gold};color:${C.goldInk};border-radius:8px;padding:5px 12px;cursor:pointer;font-family:${F.sans};font-size:12.5px;font-weight:600;white-space:nowrap}
.undo-toast-close{background:transparent;border:none;color:${C.sub};cursor:pointer;font-family:${F.sans};font-size:13px;padding:2px 4px;line-height:1}
.chart-how{margin:0 0 0 auto}
.chart-how[open]{flex-basis:100%;margin-left:0}
.chart-how summary{list-style:none;cursor:pointer;color:${C.goldInk};font-family:${F.sans};font-size:12.5px;font-weight:600;display:inline-flex;align-items:center;gap:5px;white-space:nowrap;user-select:none}
.chart-how summary::-webkit-details-marker{display:none}
.chart-how-body{margin-top:8px;padding:12px 14px;border-radius:10px;background:${C.bg};border:1px solid ${C.panelEdge};font-family:${F.sans};font-size:12.5px;color:${C.sub};line-height:1.55}
.chart-how-body p{margin:0 0 8px}
.chart-how-body p:last-child{margin-bottom:0}
.chart-sub{margin:2px 10px 6px;display:flex;align-items:center;justify-content:space-between;gap:8px 12px;flex-wrap:wrap;font-family:${F.sans};font-size:12.5px;color:${C.sub};line-height:1.45}
.crash-btn{background:transparent;border:1px solid ${C.controlEdge};color:${C.sub};border-radius:8px;padding:5px 11px;cursor:pointer;font-family:${F.sans};font-size:12px;font-weight:500;white-space:nowrap;transition:background .15s, border-color .15s, color .15s}
.crash-btn[aria-pressed="true"]{background:${C.roseTint};border-color:${C.rose};color:${C.roseInk};font-weight:600}
@media (hover: hover){.crash-btn:hover{border-color:${C.rose};color:${C.ink}}.crash-btn[aria-pressed="true"]:hover{color:${C.roseInk}}}
.crash-note{margin:6px 10px 0;font-family:${F.sans};font-size:12.5px;color:${C.roseInk};line-height:1.45}
.chart-meta{margin-top:12px;padding:0 2px;display:flex;align-items:baseline;justify-content:space-between;gap:6px 14px;flex-wrap:wrap;font-family:${F.sans};font-size:12px;color:${C.sub};line-height:1.5}
.chart-meta-note{display:inline}
.chart-meta-link{color:${C.goldInk};text-decoration:none;font-weight:500;white-space:nowrap;margin-left:4px}
.chart-meta-link:hover{text-decoration:underline}
.site-foot{margin-top:48px;padding:24px 0 20px;border-top:1px solid ${C.panelEdge};scroll-margin-top:20px;font-family:${F.sans}}
.site-foot-bar{display:flex;align-items:center;justify-content:space-between;gap:12px 24px;flex-wrap:wrap}
.site-foot-priv{margin:0;display:inline-flex;align-items:center;gap:7px;font-size:13px;color:${C.sub};line-height:1.5}
.site-foot-priv strong{color:${C.ink};font-weight:500}
.site-foot-links{display:inline-flex;align-items:center;gap:14px;flex-wrap:wrap;font-size:13px}
.site-foot-link{color:${C.goldInk};text-decoration:none;font-weight:600;white-space:nowrap}
.site-foot-link:hover{text-decoration:underline}
.site-foot-sub{color:${C.sub};text-decoration:none;font-weight:500;white-space:nowrap}
.site-foot-sub:hover{color:${C.ink};text-decoration:underline}
.site-foot-note{display:inline-flex;align-items:center;gap:8px;color:${C.sub};font-weight:500;font-size:13px}
@media (hover: hover) and (pointer: fine){.site-foot-link,.site-foot-sub{display:inline-flex;align-items:center;min-height:26px}}
@media (pointer: coarse){.chart-meta-link{margin-left:8px}.site-foot-links{gap:18px}}
`;
}
