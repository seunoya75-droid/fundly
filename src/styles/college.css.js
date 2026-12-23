// Static styles moved out of inline style={{}} props (one rule per distinct style, grouped by source module).
// Theme tokens (C, F) are interpolated at render time so light/dark still work.
export function collegeCss(C, F, P = { track: "#e6e0d3", paper: "#ffffff" }) {
  return `
/* college/ChildCard.jsx */
.u-college-ChildCard-1{font-family:${F.serif};font-size:18px;margin-bottom:4px}
.u-college-ChildCard-2{font-size:12.5px;color:${C.sub};font-family:${F.sans};margin-bottom:16px}
.u-college-ChildCard-3{margin-top:16px;padding-top:14px;border-top:1px solid ${C.panelEdge}}
.u-college-ChildCard-4{display:flex;justify-content:space-between;font-size:12.5px;font-family:${F.sans};margin-bottom:8px}
.u-college-ChildCard-5{color:${C.sub}}
.u-college-ChildCard-6{font-family:${F.mono};font-weight:600}
.u-college-ChildCard-7{height:6px;background:${C.bg};border-radius:99px;overflow:hidden}
.u-college-ChildCard-8{height:100%;transition:width .3s}
.u-college-ChildCard-9{font-size:12px;color:${C.sub};font-family:${F.sans};margin-top:6px}

/* college/PrintReport.jsx */
.u-college-PrintReport-1{display:flex;justify-content:space-between;gap:10px;padding:3.5px 0;font-size:8.5pt}
.u-college-PrintReport-2{font-weight:600;text-align:right}
.u-college-PrintReport-3{font-size:9pt;line-height:1.35}
.u-college-PrintReport-4{display:flex;justify-content:space-between;align-items:flex-end;padding-bottom:8px}
.u-college-PrintReport-5{font-size:8.5pt;font-weight:700;letter-spacing:.12em}
.u-college-PrintReport-6{font-size:21pt;font-weight:700;line-height:1.1;margin-top:2px}
.u-college-PrintReport-7{text-align:right;font-size:8.5pt}
.u-college-PrintReport-8{font-size:26pt;font-weight:700;line-height:1}
.u-college-PrintReport-9{font-size:8pt;margin-top:4px}
.u-college-PrintReport-10{flex:1;font-size:8.5pt}
.u-college-PrintReport-11{margin-top:7px}
.u-college-PrintReport-12{display:flex;justify-content:space-between;margin-bottom:3px}
.u-college-PrintReport-13{height:7px;background:${P.track};border-radius:4px;overflow:hidden}
.u-college-PrintReport-14{height:100%}
.u-college-PrintReport-15{break-inside:avoid;margin-bottom:12px}
.u-college-PrintReport-16{display:flex;flex-wrap:wrap;gap:4px 18px;font-size:8.5pt;margin-bottom:2px}
.u-college-PrintReport-17{display:inline-flex;align-items:center;gap:6px}
.u-college-PrintReport-18{font-size:11.5pt;font-weight:700;margin-bottom:4px}
.u-college-PrintReport-19{width:100%;border-collapse:collapse}
.u-college-PrintReport-20{margin-right:5px}
.u-college-PrintReport-21{font-weight:700}
.u-college-PrintReport-22{font-size:7.5pt;margin-top:4px}
.u-college-PrintReport-23{break-inside:avoid;display:grid;grid-template-columns:1fr 1fr;gap:0 26px;margin-bottom:12px}
.u-college-PrintReport-24{font-size:11.5pt;font-weight:700;margin-bottom:3px}
.u-college-PrintReport-25{font-size:7.5pt;margin-top:5px}
.u-college-PrintReport-26{display:flex;align-items:center;gap:14px;padding-top:9px;break-inside:avoid}
.u-college-PrintReport-27{flex:none;background:${P.paper}}
.u-college-PrintReport-28{font-size:7.5pt;line-height:1.45}
.u-college-PrintReport-29{font-weight:600;font-size:8.5pt;margin-bottom:2px}
.u-college-PrintReport-30{margin-top:3px}

/* college/sections/AboutSection.jsx */
.u-college-sections-AboutSection-1{margin-top:56px;scroll-margin-top:20px;padding-bottom:20px}
.u-college-sections-AboutSection-2{display:grid;grid-template-columns:1.4fr 1fr;gap:22px}
.u-college-sections-AboutSection-3{background:${C.panel};border:1px solid ${C.panelEdge};border-radius:14px;padding:24px 26px}
.u-college-sections-AboutSection-4{margin:0 0 14px;font-size:15px;color:${C.ink};line-height:1.65}
.u-college-sections-AboutSection-5{margin:0 0 16px;font-size:14px;color:${C.sub};line-height:1.65}
.u-college-sections-AboutSection-6{margin:0;font-size:14px;color:${C.sub};line-height:1.65;padding-top:16px;border-top:1px solid ${C.panelEdge}}
.u-college-sections-AboutSection-7{color:${C.goldInk};text-decoration:none;font-weight:500}
.u-college-sections-AboutSection-8{font-family:${F.sans};font-size:12px;color:${C.sub};margin-bottom:14px;font-weight:600}
.u-college-sections-AboutSection-9{margin:0 0 12px;font-size:13.5px;color:${C.sub};line-height:1.6}
.u-college-sections-AboutSection-10{margin:0;font-size:13.5px;color:${C.ink};line-height:1.6}
.u-college-sections-AboutSection-11{vertical-align:-1px;margin-right:5px}
.u-college-sections-AboutSection-12{color:${C.sub}}
.u-college-sections-AboutSection-13{margin:28px 0 0;text-align:center;font-size:12px;color:${C.sub};font-family:${F.sans}}
.u-college-sections-AboutSection-14{margin:10px auto 0;max-width:68ch;text-align:center;font-size:12px;line-height:1.55;color:${C.sub};font-family:${F.sans}}

/* college/sections/AssumptionsCard.jsx */
.u-college-sections-AssumptionsCard-1{background:${C.panel};border:1px solid ${C.panelEdge};border-radius:14px;overflow:hidden}
.u-college-sections-AssumptionsCard-2{width:100%;display:flex;align-items:center;justify-content:space-between;gap:12px;background:transparent;border:none;cursor:pointer;padding:0;scroll-margin-top:16px}
.u-college-sections-AssumptionsCard-3{font-family:${F.serif};font-size:16px;color:${C.ink}}
.u-college-sections-AssumptionsCard-4{display:flex;align-items:center;gap:10px}
.u-college-sections-AssumptionsCard-5{font-family:${F.sans};font-size:12.5px;color:${C.sub}}
.u-college-sections-AssumptionsCard-6{margin-top:18px;display:grid;grid-template-columns:repeat(auto-fit, minmax(240px, 1fr));gap:24px 32px}
.u-college-sections-AssumptionsCard-6 .u-ui-1{margin-bottom:10px}
.u-college-sections-AssumptionsCard-7{font-size:12px;color:${C.sub};font-family:${F.sans};margin-top:0;line-height:1.5}
.u-college-sections-AssumptionsCard-8{scroll-margin-top:80px;border-top:1px solid ${C.panelEdge}}
.u-college-sections-AssumptionsCard-9{width:100%;display:flex;align-items:center;justify-content:space-between;gap:12px;background:transparent;border:none;cursor:pointer;padding:0}
.u-college-sections-AssumptionsCard-10{font-family:${F.serif};font-size:16px;color:${C.ink};text-align:left}
.u-college-sections-AssumptionsCard-11{display:flex;align-items:center;gap:10px;text-align:right;min-width:0}
.u-college-sections-AssumptionsCard-12{font-family:${F.sans};font-size:12.5px}
.u-college-sections-AssumptionsCard-13{margin-top:16px}
.u-college-sections-AssumptionsCard-14{display:flex;gap:20px;flex-wrap:wrap;align-items:flex-end}
.u-college-sections-AssumptionsCard-15{display:flex;flex-direction:column;gap:6px;font-size:13px;font-weight:500;color:${C.ink};font-family:${F.sans}}
.u-college-sections-AssumptionsCard-16{font-family:${F.sans};font-size:14px;color:${C.ink};background:${C.bg};border:1px solid ${C.controlEdge};border-radius:8px;padding:9px 11px;min-width:180px;cursor:pointer}
.u-college-sections-AssumptionsCard-17{display:inline-flex;gap:3px;background:${C.bg};border:1px solid ${C.controlEdge};border-radius:8px;padding:3px}
.u-college-sections-AssumptionsCard-18{margin-top:16px;font-size:13.5px;color:${C.sub};font-family:${F.sans};line-height:1.5}
.u-college-sections-AssumptionsCard-19{color:${C.ink}}
.u-college-sections-AssumptionsCard-20{font-size:14.5px;color:${C.ink};font-family:${F.sans};line-height:1.55}
.u-college-sections-AssumptionsCard-21{font-family:${F.mono}}
.u-college-sections-AssumptionsCard-22{color:${C.jadeInk};font-family:${F.mono}}
.u-college-sections-AssumptionsCard-23{margin-top:12px;display:flex;align-items:center;gap:8px;font-size:12.5px;color:${C.sub};font-family:${F.sans};flex-wrap:wrap}
.u-college-sections-AssumptionsCard-24{width:62px;font-family:${F.mono};font-size:13px;color:${C.ink};background:${C.bg};border:1px solid ${C.controlEdge};border-radius:8px;padding:5px 8px;text-align:right}
.u-college-sections-AssumptionsCard-25{margin-top:10px;font-size:12px;color:${C.sub};font-family:${F.sans};line-height:1.45}
.u-college-sections-AssumptionsCard-26{margin-top:12px;font-size:12px;font-family:${F.sans}}
.u-college-sections-AssumptionsCard-27{color:${C.goldInk};text-decoration:none;font-weight:500}

/* college/sections/ControlsSidebar.jsx */
.u-college-sections-ControlsSidebar-1{display:flex;justify-content:space-between;align-items:baseline;gap:8px}
.u-college-sections-ControlsSidebar-2{background:transparent;border:none;color:${C.sub};cursor:pointer;font-family:${F.sans};font-size:12px;text-decoration:underline;padding:0;white-space:nowrap}
.u-college-sections-ControlsSidebar-3{font-size:12.5px;color:${C.sub};font-family:${F.sans};margin-bottom:10px}
.u-college-sections-ControlsSidebar-4{display:flex;gap:8px;margin-bottom:6px}
.u-college-sections-ControlsSidebar-5{height:1px;background:${C.panelEdge};margin:22px 0}
.u-college-sections-ControlsSidebar-6{display:flex;gap:6px}
.u-college-sections-ControlsSidebar-7{font-size:12px;color:${C.sub};font-family:${F.sans};margin-top:9px;line-height:1.45}
.u-college-sections-ControlsSidebar-8{color:${C.ink}}
.u-college-sections-ControlsSidebar-9{margin-top:16px;scroll-margin-top:80px}
.u-college-sections-ControlsSidebar-10{display:flex;justify-content:space-between;align-items:baseline;gap:10px;margin-bottom:7px}
.u-college-sections-ControlsSidebar-11{font-size:13px;font-weight:500;color:${C.ink};font-family:${F.sans}}
.u-college-sections-ControlsSidebar-12{color:${C.sub};font-size:12px}
.u-college-sections-ControlsSidebar-13{font-family:${F.mono};font-size:13px;font-weight:600;white-space:nowrap;flex-shrink:0}
.u-college-sections-ControlsSidebar-14{width:100%}
.u-college-sections-ControlsSidebar-15{font-size:12px;color:${C.sub};font-family:${F.sans};margin-top:5px;line-height:1.45}
.u-college-sections-ControlsSidebar-16{width:9px;height:9px;border-radius:50%;flex-shrink:0}
.u-college-sections-ControlsSidebar-17{font-family:${F.serif};font-size:17px;color:${C.ink};font-weight:600}
.u-college-sections-ControlsSidebar-18{margin-left:auto;font-family:${F.sans};font-size:12px;color:${C.sub};white-space:nowrap}
.u-college-sections-ControlsSidebar-19{font-family:${F.mono};color:${C.ink}}
.u-college-sections-ControlsSidebar-20{font-family:${F.mono}}
.u-college-sections-ControlsSidebar-21{display:inline-flex;flex-shrink:0}
.u-college-sections-ControlsSidebar-22{width:100%;box-sizing:border-box;background:${C.bg};border:1px solid ${C.controlEdge};border-radius:8px;padding:10px 12px;color:${C.ink};font-family:${F.sans};font-size:14px;margin-bottom:18px}
.u-college-sections-ControlsSidebar-23{margin-top:10px;background:${C.bg};border:1px solid ${C.panelEdge};border-radius:8px;padding:11px 13px}
.u-college-sections-ControlsSidebar-24{font-size:12.5px;color:${C.sub};font-family:${F.sans}}
.u-college-sections-ControlsSidebar-25{display:flex;align-items:baseline;gap:10px}
.u-college-sections-ControlsSidebar-26{font-family:${F.mono};font-size:15px;font-weight:600;font-variant-numeric:tabular-nums}
.u-college-sections-ControlsSidebar-27{background:transparent;border:none;color:${C.sub};cursor:pointer;font-family:${F.sans};font-size:12px;text-decoration:underline;padding:0}
.u-college-sections-ControlsSidebar-28{font-size:12px;color:${C.sub};font-family:${F.sans};margin-top:4px}
.u-college-sections-ControlsSidebar-29{margin-top:12px}
.u-college-sections-ControlsSidebar-30{background:transparent;border:none;cursor:pointer;font-family:${F.sans};font-size:12px;padding:0;margin-top:-8px}

/* college/sections/HowItWorks.jsx */
.u-college-sections-HowItWorks-1{margin-top:64px;scroll-margin-top:20px}
.u-college-sections-HowItWorks-2{font-family:${F.serif};font-weight:600;font-size:clamp(24px,3.5vw,34px);margin:4px 0 28px;letter-spacing:-.01em}
.u-college-sections-HowItWorks-3{display:flex;gap:18px;flex-wrap:wrap}
.u-college-sections-HowItWorks-4{margin-top:14px;font-size:14px;color:${C.sub};line-height:1.6}
.u-college-sections-HowItWorks-5{cursor:pointer;color:${C.goldInk};font-weight:600;font-size:13.5px}
.u-college-sections-HowItWorks-6{margin:10px 0 0;max-width:68ch}

/* college/sections/PageHeader.jsx */
.u-college-sections-PageHeader-1{margin-bottom:24px;display:flex;justify-content:space-between;align-items:flex-end;flex-wrap:wrap;gap:14px 24px;scroll-margin-top:20px}
.u-college-sections-PageHeader-2{flex:1 1 420px;min-width:0}
.u-college-sections-PageHeader-3{font-family:${F.sans};font-size:12px;letter-spacing:.16em;color:${C.goldInk};text-transform:uppercase;font-weight:600}
.u-college-sections-PageHeader-4{font-family:${F.serif};font-weight:600;font-size:clamp(30px,4.4vw,46px);margin:6px 0 0;line-height:1.06;letter-spacing:-.02em}
.u-college-sections-PageHeader-5{font-style:italic;color:${C.goldInk}}
.u-college-sections-PageHeader-6{color:${C.sub};margin:8px 0 0;max-width:560px;font-size:14.5px;line-height:1.5}
.u-college-sections-PageHeader-7{display:flex;gap:10px;flex-wrap:wrap}
.u-college-sections-PageHeader-8{position:relative}
.u-college-sections-PageHeader-9{background:transparent;border:1px solid ${C.controlEdge};color:${C.ink};border-radius:8px;padding:9px 14px;cursor:pointer;font-family:${F.sans};font-size:13px;white-space:nowrap}
.u-college-sections-PageHeader-10{position:absolute;right:0;top:calc(100% + 6px);background:${C.panel};border:1px solid ${C.controlEdge};border-radius:14px;padding:6px;min-width:215px;z-index:40;box-shadow:${C.menuShadow}}
.u-college-sections-PageHeader-11{display:flex;align-items:center;gap:5px;font-size:12px;color:${C.sub};font-family:${F.sans}}
.u-college-sections-PageHeader-12{flex-shrink:0}

/* college/sections/ResultCard.jsx */
.u-college-sections-ResultCard-1{background:${C.panel};border:1px solid ${C.panelEdge};border-radius:14px;padding:22px 10px 14px}
.u-college-sections-ResultCard-2{padding:0 10px 14px}
.u-college-sections-ResultCard-3{margin-bottom:10px;display:flex;align-items:center;gap:8px;flex-wrap:wrap}
.u-college-sections-ResultCard-4{font-family:${F.sans};font-size:12px;color:${C.goldInk};background:${C.goldTint};border:1px solid ${C.gold};border-radius:999px;padding:2px 10px;white-space:nowrap;font-weight:600}
.u-college-sections-ResultCard-5{font-family:${F.sans};font-size:12px;color:${C.sub}}
.u-college-sections-ResultCard-6{font-family:${F.sans};font-size:clamp(32px, 7vw, 48px);font-weight:600;color:${C.ink};letter-spacing:-.02em;line-height:1;font-variant-numeric:tabular-nums}
.u-college-sections-ResultCard-7{margin-top:12px}
.u-college-sections-ResultCard-8{display:flex;justify-content:space-between;align-items:baseline;font-family:${F.sans};font-size:12.5px;color:${C.sub};margin-bottom:6px;gap:4px 8px;flex-wrap:wrap}
.u-college-sections-ResultCard-9{color:${C.jadeInk};font-weight:600}
.u-college-sections-ResultCard-10{font-family:${F.mono}}
.u-college-sections-ResultCard-11{height:6px;background:${C.bg};border:1px solid ${C.panelEdge};border-radius:999px;overflow:hidden}
.u-college-sections-ResultCard-12{height:100%;border-radius:999px;transition:width .2s ease}
.u-college-sections-ResultCard-13{margin-top:7px;font-size:12px;color:${C.sub};font-family:${F.sans}}
.u-college-sections-ResultCard-14{background:transparent;border:none;color:${C.goldInk};cursor:pointer;font-family:${F.sans};font-size:12px;text-decoration:underline;padding:0}
.u-college-sections-ResultCard-15{margin-top:12px;font-family:${F.sans};font-size:13px;color:${C.sub}}
.u-college-sections-ResultCard-16{color:${C.steelInk};font-weight:600;font-family:${F.mono}}
.u-college-sections-ResultCard-17{font-weight:600;font-family:${F.mono}}
.u-college-sections-ResultCard-18{margin-top:8px;font-size:12px;color:${C.sub};font-family:${F.sans};line-height:1.5}
.u-college-sections-ResultCard-19{cursor:pointer;color:${C.goldInk};font-weight:600}
.u-college-sections-ResultCard-20{margin:6px 0 0}
.u-college-sections-ResultCard-21{margin:14px 10px 2px;padding:12px 0 2px;border-top:1px solid ${C.panelEdge};display:flex;gap:10px;align-items:flex-start}
.u-college-sections-ResultCard-22{color:${C.goldInk};font-size:10px;line-height:2;flex-shrink:0}
.u-college-sections-ResultCard-23{margin:0;font-size:13.5px;color:${C.ink};line-height:1.5}
.u-college-sections-ResultCard-24{display:flex;gap:18px;padding:12px 10px 0;font-size:13px;font-family:${F.sans};flex-wrap:wrap}
.college-breakdown{padding:8px 10px 0;font-size:12.5px;color:${C.sub};font-family:${F.sans};line-height:1.5}

/* College.jsx */
.u-College-1{position:fixed;top:0;left:0;right:0;z-index:50;transition:transform .28s cubic-bezier(.4,0,.2,1);background:${C.barBg};backdrop-filter:blur(14px);border-bottom:1px solid ${C.panelEdge}}
.u-College-2{max-width:1180px;margin:0 auto;padding:11px clamp(16px,4vw,52px);display:flex;align-items:center;gap:16px;flex-wrap:wrap;font-family:${F.sans};font-size:13px}
.u-College-3{color:${C.goldInk};font-weight:600}
.u-College-4{width:1px;height:20px;background:${C.panelEdge}}
.u-College-5{margin-left:auto;color:${C.sub};text-decoration:none;border:1px solid ${C.panelEdge};border-radius:8px;padding:5px 12px;font-size:12px;white-space:nowrap}
.u-College-6{max-width:1180px;margin:0 auto}
.u-College-7{display:grid;grid-template-columns:340px 1fr;gap:24px;align-items:start}
.u-College-8{min-width:0}
.u-College-9{text-decoration:none;margin-bottom:14px;padding:9px 14px;border-radius:8px;border:1.5px solid ${C.gold};background:${C.goldTint};align-items:center;justify-content:space-between;gap:12px}
.u-College-10{color:${C.ink};font-family:${F.sans};font-size:13.5px;font-weight:600}
.u-College-11{color:${C.goldInk};font-size:18px;font-weight:700;flex-shrink:0}
.u-College-12{display:flex;align-items:center;gap:10px;margin-bottom:12px;flex-wrap:wrap}
.u-College-13{font-size:12.5px;color:${C.sub};font-family:${F.sans};font-weight:500}
.u-College-14{display:flex;align-items:center;gap:6px;margin-bottom:14px;flex-wrap:wrap;font-size:12.5px;color:${C.sub};font-family:${F.sans}}
.u-College-15{color:${C.ink};font-weight:600}
.u-College-16{background:transparent;border:none;color:${C.goldInk};cursor:pointer;font-family:${F.sans};font-size:12.5px;text-decoration:underline;padding:0;margin-left:2px}
.u-College-17{opacity:0.45}
.u-College-18{background:transparent;border:none;color:${C.goldInk};cursor:pointer;font-family:${F.sans};font-size:12.5px;text-decoration:underline;padding:0}
.u-College-19{font-size:12px;color:${C.sub};font-family:${F.sans};margin-top:10px;line-height:1.45;padding:0 4px}
.u-College-20{color:${C.ink}}
.u-College-21{display:flex;gap:16px;margin-top:20px;flex-wrap:wrap}
.u-College-22{margin-top:14px;font-size:12px;color:${C.sub};font-family:${F.sans};line-height:1.5;padding:0 2px}
.u-College-23{color:${C.goldInk};text-decoration:none}
.u-College-how{margin-top:8px;font-size:12.5px;color:${C.sub};font-family:${F.sans};line-height:1.55;padding:0 2px}
.u-College-how-sum{cursor:pointer;color:${C.goldInk};display:inline-flex;align-items:center;gap:6px;font-weight:600}
.u-College-how-body{margin-top:8px;max-width:760px}
.u-College-how-p{margin:0 0 8px}
`;
}
