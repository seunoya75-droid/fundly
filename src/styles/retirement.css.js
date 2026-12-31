// Static styles moved out of inline style={{}} props (one rule per distinct style, grouped by source module).
// Theme tokens (C, F) are interpolated at render time so light/dark still work.
export function retirementCss(C, F, P = { track: "#e6e0d3", paper: "#ffffff" }) {
  return `
/* retirement/panels/AssumptionsPanelBody.jsx */
.u-retirement-panels-AssumptionsPanelBody-1{display:grid;grid-template-columns:repeat(auto-fit, minmax(240px, 1fr));gap:24px 32px}
.u-retirement-panels-AssumptionsPanelBody-1 .u-ui-1{margin-bottom:10px}
.u-retirement-panels-AssumptionsPanelBody-2{font-size:12px;color:${C.sub};font-family:${F.sans};margin-top:0;margin-bottom:0;line-height:1.5}
.u-retirement-panels-AssumptionsPanelBody-3{margin-top:0;margin-bottom:8px}
.u-retirement-panels-AssumptionsPanelBody-4{width:100%;box-sizing:border-box;background:${C.bg};border:1px solid ${C.controlEdge};border-radius:8px;padding:7px 10px;color:${C.ink};font-family:${F.sans};font-size:13px;cursor:pointer}
.u-retirement-panels-AssumptionsPanelBody-5{font-size:12px;color:${C.sub};font-family:${F.sans};margin-bottom:0;line-height:1.5}
.u-retirement-panels-AssumptionsPanelBody-6{width:100%;display:flex;align-items:center;justify-content:space-between;gap:10px;background:transparent;border:none;border-top:1px solid ${C.panelEdge};cursor:pointer;margin-top:20px;padding:14px 0 2px;text-align:left;font-family:${F.sans};font-size:13px;font-weight:600;color:${C.goldInk}}
.u-retirement-panels-AssumptionsPanelBody-7{display:flex;align-items:center;gap:6px;color:${C.sub};font-weight:400;font-size:12px}
.u-retirement-panels-AssumptionsPanelBody-8{margin-top:16px}

/* retirement/panels/HealthPanelBody.jsx */
.u-retirement-panels-HealthPanelBody-1{display:grid;grid-template-columns:repeat(auto-fit, minmax(240px, 1fr));gap:12px 32px}
.u-retirement-panels-HealthPanelBody-2{max-width:360px}
.u-retirement-panels-HealthPanelBody-3{font-size:12px;color:${C.sub};font-family:${F.sans};line-height:1.55;margin-top:-6px}

/* retirement/panels/ReadinessPanelBody.jsx */
.u-retirement-panels-ReadinessPanelBody-1{font-family:${F.sans};font-size:12px;color:${C.sub};margin-bottom:6px}

/* retirement/panels/SsTimingPanelBody.jsx */
.u-retirement-panels-SsTimingPanelBody-1{font-size:13px;color:${C.sub};font-family:${F.sans};line-height:1.55;margin-bottom:14px}
.u-retirement-panels-SsTimingPanelBody-2{color:${C.ink}}
.u-retirement-panels-SsTimingPanelBody-3{font-size:13px;color:${C.ink};font-family:${F.sans}}
.u-retirement-panels-SsTimingPanelBody-4{overflow-x:auto}
.u-retirement-panels-SsTimingPanelBody-5{width:100%;border-collapse:collapse;font-family:${F.sans};font-size:13px}
.u-retirement-panels-SsTimingPanelBody-6{font-weight:600;font-size:12px;color:${C.sub};padding:6px 8px;border-bottom:1px solid ${C.panelEdge};white-space:nowrap}
.u-retirement-panels-SsTimingPanelBody-7{padding:9px 8px;border-bottom:1px solid ${C.panelEdge};color:${C.ink};font-weight:600}
.u-retirement-panels-SsTimingPanelBody-8{color:${C.sub};font-weight:400}
.u-retirement-panels-SsTimingPanelBody-9{padding:9px 8px;border-bottom:1px solid ${C.panelEdge};text-align:right;font-family:${F.mono}}
.u-retirement-panels-SsTimingPanelBody-10{padding:9px 8px;border-bottom:1px solid ${C.panelEdge};text-align:right;font-family:${F.mono};color:${C.ink};font-weight:600}
.u-retirement-panels-SsTimingPanelBody-11{padding:6px 8px;border-bottom:1px solid ${C.panelEdge};text-align:right;white-space:nowrap}
.u-retirement-panels-SsTimingPanelBody-12{font-size:12px;color:${C.goldInk};font-weight:600;font-family:${F.sans}}
.u-retirement-panels-SsTimingPanelBody-13{background:transparent;border:1px solid ${C.goldInk};color:${C.goldInk};border-radius:8px;padding:3px 10px;cursor:pointer;font-family:${F.sans};font-size:12px;font-weight:600}
.u-retirement-panels-SsTimingPanelBody-14{font-size:12px;color:${C.sub};font-family:${F.sans};margin-top:10px;line-height:1.5}

/* retirement/panels/StrategyPanelBody.jsx */
.u-retirement-panels-StrategyPanelBody-1{font-size:13px;color:${C.sub};font-family:${F.sans};line-height:1.55;margin-bottom:14px}
.u-retirement-panels-StrategyPanelBody-2{display:grid;grid-template-columns:repeat(auto-fit, minmax(210px, 1fr));gap:12px;align-items:stretch}
.u-retirement-panels-StrategyPanelBody-3{display:flex;justify-content:space-between;align-items:flex-start;gap:10px}
.u-retirement-panels-StrategyPanelBody-4{font-family:${F.serif};font-size:16px;font-weight:600;line-height:1.2}
.u-retirement-panels-StrategyPanelBody-5{width:6px;height:6px;border-radius:50%;background:${C.bg}}
.u-retirement-panels-StrategyPanelBody-6{margin-top:6px}
.u-retirement-panels-StrategyPanelBody-7{display:inline-block;font-size:12px;font-weight:600;color:${C.jadeInk};background:${C.jadeTint};border:1px solid ${C.jade};border-radius:999px;padding:1px 8px;font-family:${F.sans};line-height:1.5}
.u-retirement-panels-StrategyPanelBody-8{display:flex;align-items:center;flex-wrap:wrap;gap:4px 6px;margin-top:10px;font-size:12px;color:${C.sub};font-family:${F.sans}}
.u-retirement-panels-StrategyPanelBody-9{opacity:0.55}
.u-retirement-panels-StrategyPanelBody-10{display:inline-flex;align-items:center;gap:4px;color:${C.ink};font-weight:500}
.u-retirement-panels-StrategyPanelBody-11{width:7px;height:7px;border-radius:2px;flex-shrink:0}
.u-retirement-panels-StrategyPanelBody-12{display:inline-flex;align-items:center;gap:5px;color:${C.ink};font-weight:500}
.u-retirement-panels-StrategyPanelBody-13{display:inline-flex;gap:2px}
.u-retirement-panels-StrategyPanelBody-14{width:6px;height:6px;border-radius:2px}
.u-retirement-panels-StrategyPanelBody-15{font-size:12px;color:${C.sub};line-height:1.5;margin:8px 0 12px;flex:1}
.u-retirement-panels-StrategyPanelBody-16{border-top:1px solid ${C.panelEdge};padding-top:10px;margin-top:auto}
.u-retirement-panels-StrategyPanelBody-17{font-family:${F.mono};font-size:13px;display:flex;justify-content:space-between;align-items:baseline;gap:8px}
.u-retirement-panels-StrategyPanelBody-18{color:${C.sub};font-family:${F.sans};font-size:12px}
.u-retirement-panels-StrategyPanelBody-19{font-weight:600;font-variant-numeric:tabular-nums}
.u-retirement-panels-StrategyPanelBody-20{font-family:${F.mono};font-size:13px;display:flex;justify-content:space-between;align-items:baseline;gap:8px;margin-top:4px}
.u-retirement-panels-StrategyPanelBody-21{font-weight:600;color:${C.ink};font-variant-numeric:tabular-nums}
.u-retirement-panels-StrategyPanelBody-22{font-size:12px;color:${C.sub};font-family:${F.sans};margin-top:12px;line-height:1.5}

/* retirement/panels/SurvivorPanelBody.jsx */
.u-retirement-panels-SurvivorPanelBody-1{font-size:13px;color:${C.sub};font-family:${F.sans};margin-bottom:14px;line-height:1.55;max-width:620px}
.u-retirement-panels-SurvivorPanelBody-2{max-width:420px;margin-bottom:12px}
.u-retirement-panels-SurvivorPanelBody-3{display:grid;grid-template-columns:repeat(auto-fit, minmax(240px, 1fr));gap:12px 32px}
.u-retirement-panels-SurvivorPanelBody-4{margin-top:4px;max-width:500px}
.u-retirement-panels-SurvivorPanelBody-5{font-size:13px;font-weight:500;color:${C.ink};font-family:${F.sans};margin-bottom:6px}
.u-retirement-panels-SurvivorPanelBody-6{font-size:12px;color:${C.sub};font-family:${F.sans};margin-top:6px;line-height:1.5}

/* retirement/panels/TaxesPanelBody.jsx */
.u-retirement-panels-TaxesPanelBody-1{display:grid;grid-template-columns:repeat(auto-fit, minmax(220px, 1fr));gap:0 28px}
.u-retirement-panels-TaxesPanelBody-2{display:flex;justify-content:space-between;gap:10px;padding:8px 0;border-bottom:1px solid ${C.panelEdge};font-size:13.5px;font-family:${F.sans}}
.u-retirement-panels-TaxesPanelBody-3{color:${C.sub}}
.u-retirement-panels-TaxesPanelBody-4{white-space:nowrap;flex-shrink:0;font-family:${F.mono};color:${C.ink};font-weight:600}
.u-retirement-panels-TaxesPanelBody-5{margin-top:12px;font-size:12px;color:${C.sub};font-family:${F.sans};line-height:1.5}
.u-retirement-panels-TaxesPanelBody-6{background:transparent;border:none;color:${C.goldInk};cursor:pointer;font-family:${F.sans};font-size:12px;text-decoration:underline;padding:0}
.u-retirement-panels-TaxesPanelBody-7{margin-top:14px;font-size:12.5px;color:${C.sub};font-family:${F.sans};line-height:1.55}
.u-retirement-panels-TaxesPanelBody-8{font-size:13.5px;color:${C.sub};font-family:${F.sans}}

/* retirement/panels/WhatIfPanelBody.jsx */
.u-retirement-panels-WhatIfPanelBody-1{font-size:13px;color:${C.sub};font-family:${F.sans};line-height:1.55;margin-bottom:6px}

/* retirement/panels/YearTablePanelBody.jsx */
.u-retirement-panels-YearTablePanelBody-1{max-width:360px;margin-bottom:12px}
.u-retirement-panels-YearTablePanelBody-2{position:relative}
.u-retirement-panels-YearTablePanelBody-3{overflow:auto;max-height:420px;border:1px solid ${C.panelEdge};border-radius:8px}
.u-retirement-panels-YearTablePanelBody-4{width:100%;border-collapse:collapse;font-family:${F.sans};font-size:12.5px}
.u-retirement-panels-YearTablePanelBody-5{position:sticky;top:0;background:${C.panel};font-weight:600;font-size:12px;color:${C.sub};padding:8px 10px;border-bottom:1px solid ${C.panelEdge};white-space:nowrap}
.u-retirement-panels-YearTablePanelBody-6{position:absolute;left:1px;right:1px;bottom:1px;height:36px;border-radius:0 0 8px 8px;background:linear-gradient(to bottom, transparent, ${C.panel});pointer-events:none}
.u-retirement-panels-YearTablePanelBody-7{font-size:12px;color:${C.sub};font-family:${F.sans};margin-top:8px}

/* retirement/parts.jsx */
.u-retirement-parts-1{padding:10px 13px;min-width:0}
.u-retirement-parts-2{font-family:${F.sans};font-size:12px;letter-spacing:.05em;text-transform:uppercase;color:${C.sub};font-weight:600;line-height:1.3}
.u-retirement-parts-3{font-family:${F.mono};font-size:16.5px;font-weight:600;margin-top:3px;white-space:nowrap;font-variant-numeric:tabular-nums}
.u-retirement-parts-4{font-family:${F.sans};font-size:12px;color:${C.sub};margin-top:2px;line-height:1.35}
.u-retirement-parts-5{background:${C.panel};border:1px solid ${C.panelEdge};border-radius:14px;overflow:hidden}
.u-retirement-parts-6{width:100%;display:flex;align-items:center;justify-content:space-between;gap:12px;background:transparent;border:none;cursor:pointer;padding:0}
.u-retirement-parts-7{font-family:${F.serif};font-size:16px;color:${C.ink};text-align:left}
.u-retirement-parts-8{display:flex;align-items:center;gap:10px;text-align:right;min-width:0}
.u-retirement-parts-9{font-family:${F.sans};font-size:12.5px}
.u-retirement-parts-10{margin-top:16px}
.u-retirement-parts-11{display:flex;gap:6px}
.u-retirement-parts-12{background:${C.tipBg};border:1px solid ${C.panelEdge};border-radius:10px;padding:10px 14px;font-family:${F.sans};font-size:13px;box-shadow:0 8px 24px rgba(0,0,0,.18)}
.u-retirement-parts-13{color:${C.sub};margin-bottom:6px}
.u-retirement-parts-14{margin-top:2px;font-family:${F.mono};font-variant-numeric:tabular-nums;color:${C.ink};display:flex;gap:8px;align-items:baseline}
.u-retirement-parts-15{width:8px;height:8px;border-radius:2px;flex-shrink:0;align-self:center}
.u-retirement-parts-16{color:${C.sub};font-family:${F.sans}}
.u-retirement-parts-17{margin-left:auto;padding-left:12px}
.u-retirement-parts-18{margin-top:6px;padding-top:6px;border-top:1px solid ${C.panelEdge};font-family:${F.mono};color:${C.ink};display:flex;justify-content:space-between}
.u-retirement-parts-19{font-family:${F.sans};color:${C.sub}}
.u-retirement-parts-20{margin-top:2px;display:flex;gap:14px;justify-content:space-between;font-family:${F.mono};color:${C.ink}}
.u-retirement-parts-21{display:flex;justify-content:space-between;align-items:baseline;gap:14px;padding:10px 0;border-top:1px solid ${C.panelEdge};font-family:${F.sans};flex-wrap:wrap}
.u-retirement-parts-22{font-size:13.5px;color:${C.ink}}
.u-retirement-parts-23{display:flex;align-items:baseline;gap:10px;margin-left:auto;text-align:right}
.u-retirement-parts-24{font-size:12px;color:${C.sub}}
.u-retirement-parts-25{font-family:${F.mono};font-size:14px;font-weight:600;color:${C.ink};min-width:92px}
.u-retirement-parts-26{min-width:58px;display:inline-flex;justify-content:flex-end}
.u-retirement-parts-27{background:transparent;border:1px solid ${C.goldInk};color:${C.goldInk};border-radius:8px;padding:3px 10px;cursor:pointer;font-family:${F.sans};font-size:12px;font-weight:600}
.u-retirement-parts-28{display:flex;gap:12px;align-items:flex-start;padding:12px 0;border-top:1px solid ${C.panelEdge}}
.u-retirement-parts-29{flex:1;min-width:0}
.u-retirement-parts-30{display:flex;justify-content:space-between;gap:12px;align-items:baseline;flex-wrap:wrap}
.u-retirement-parts-31{font-family:${F.sans};font-size:14px;color:${C.ink};font-weight:600}
.u-retirement-parts-32{margin-left:auto;font-family:${F.mono};font-size:14px;font-weight:600}
.u-retirement-parts-34{font-family:${F.sans};font-size:12px;font-weight:500;color:${C.sub};margin-left:6px}
.u-retirement-parts-33{font-family:${F.sans};font-size:12px;color:${C.sub};margin-top:3px;line-height:1.5}

/* retirement/sections/AboutSection.jsx */
.u-retirement-sections-AboutSection-1{margin-top:56px;scroll-margin-top:20px;padding-bottom:20px}
.u-retirement-sections-AboutSection-2{display:grid;grid-template-columns:1.4fr 1fr;gap:22px}
.u-retirement-sections-AboutSection-3{background:${C.panel};border:1px solid ${C.panelEdge};border-radius:14px;padding:24px 26px}
.u-retirement-sections-AboutSection-4{margin:0 0 14px;font-size:15px;color:${C.ink};line-height:1.65}
.u-retirement-sections-AboutSection-5{margin:0 0 16px;font-size:14px;color:${C.sub};line-height:1.65}
.u-retirement-sections-AboutSection-6{margin:0;font-size:14px;color:${C.sub};line-height:1.65;padding-top:16px;border-top:1px solid ${C.panelEdge}}
.u-retirement-sections-AboutSection-7{color:${C.goldInk};text-decoration:none;font-weight:500}
.u-retirement-sections-AboutSection-8{font-family:${F.sans};font-size:12px;color:${C.sub};margin-bottom:14px;font-weight:600}
.u-retirement-sections-AboutSection-9{margin:0 0 12px;font-size:13.5px;color:${C.sub};line-height:1.6}
.u-retirement-sections-AboutSection-10{margin:0;font-size:13.5px;color:${C.ink};line-height:1.6}
.u-retirement-sections-AboutSection-11{vertical-align:-1px;margin-right:5px}
.u-retirement-sections-AboutSection-12{color:${C.sub}}
.u-retirement-sections-AboutSection-13{margin:28px 0 0;text-align:center;font-size:12px;color:${C.sub};font-family:${F.sans}}
.u-retirement-sections-AboutSection-14{margin:10px 0 0;text-align:center;font-size:12px;color:${C.sub};font-family:${F.sans}}
.u-retirement-sections-AboutSection-15{margin:10px auto 0;max-width:68ch;text-align:center;font-size:12px;line-height:1.55;color:${C.sub};font-family:${F.sans}}

/* retirement/sections/ControlsSidebar.jsx */
.u-retirement-sections-ControlsSidebar-1{display:flex;justify-content:space-between;align-items:baseline;gap:8px}
.u-retirement-sections-ControlsSidebar-2{background:transparent;border:none;color:${C.sub};cursor:pointer;font-family:${F.sans};font-size:12px;text-decoration:underline;padding:0;white-space:nowrap}
.u-retirement-sections-ControlsSidebar-3{font-size:12.5px;color:${C.sub};font-family:${F.sans};margin-bottom:6px}
.u-retirement-sections-ControlsSidebar-4{font-size:12px;color:${C.sub};font-family:${F.sans};margin-top:8px}
.u-retirement-sections-ControlsSidebar-5{margin-top:18px;border:1px solid ${C.panelEdge};border-radius:14px;padding:15px 16px 17px}
.u-retirement-sections-ControlsSidebar-11{margin-top:10px;padding-top:12px;border-top:1px solid ${C.panelEdge}}
.u-retirement-sections-ControlsSidebar-12{font-size:12px;color:${C.sub};font-family:${F.sans};margin-top:6px;line-height:1.45}
.u-retirement-sections-ControlsSidebar-13{color:${C.ink};font-family:${F.mono}}
.u-retirement-sections-ControlsSidebar-14{font-family:${F.serif};font-size:17px;color:${C.ink};font-weight:600;margin-bottom:14px}
.u-retirement-sections-ControlsSidebar-15{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;margin:0 0 8px}
.u-retirement-sections-ControlsSidebar-16{font-size:12px}
.u-retirement-sections-ControlsSidebar-17{font-size:12px;font-family:${F.mono};font-variant-numeric:tabular-nums}
.u-retirement-sections-ControlsSidebar-18{font-size:12px;color:${C.sub};font-family:${F.sans};line-height:1.5}
.u-retirement-sections-ControlsSidebar-19{color:${C.ink}}
.u-retirement-sections-ControlsSidebar-20{margin-top:4px}
.u-retirement-sections-ControlsSidebar-21{display:flex;justify-content:space-between;align-items:baseline;gap:8px;margin-bottom:8px}
.u-retirement-sections-ControlsSidebar-22{font-size:13px;font-weight:500;color:${C.ink};font-family:${F.sans}}
.u-retirement-sections-ControlsSidebar-23{font-size:12px;color:${C.ink};font-family:${F.mono};font-variant-numeric:tabular-nums}
.u-retirement-sections-ControlsSidebar-24{width:100%;box-sizing:border-box;background:${C.bg};border:1px solid ${C.controlEdge};border-radius:8px;padding:9px 12px;color:${C.ink};font-family:${F.sans};font-size:14px;cursor:pointer}
.u-retirement-sections-ControlsSidebar-25{font-size:12px;color:${C.sub};font-family:${F.sans};margin-top:7px;line-height:1.5}

/* retirement/sections/HowItWorks.jsx */
.u-retirement-sections-HowItWorks-1{margin-top:64px;scroll-margin-top:20px}
.u-retirement-sections-HowItWorks-2{font-family:${F.serif};font-weight:600;font-size:clamp(24px,3.5vw,34px);margin:4px 0 28px;letter-spacing:-.01em}
.u-retirement-sections-HowItWorks-3{display:flex;gap:18px;flex-wrap:wrap}
.u-retirement-sections-HowItWorks-4{margin-top:14px;font-size:14px;color:${C.sub};line-height:1.6}
.u-retirement-sections-HowItWorks-5{cursor:pointer;color:${C.goldInk};font-weight:600;font-size:13.5px}
.u-retirement-sections-HowItWorks-6{margin:10px 0 0;max-width:68ch}

/* retirement/sections/PageHeader.jsx */
.u-retirement-sections-PageHeader-1{margin-bottom:24px;display:flex;justify-content:space-between;align-items:flex-end;flex-wrap:wrap;gap:14px 24px;scroll-margin-top:20px}
.u-retirement-sections-PageHeader-2{flex:1 1 420px;min-width:0}
.u-retirement-sections-PageHeader-3{font-family:${F.sans};font-size:12px;letter-spacing:.16em;color:${C.goldInk};text-transform:uppercase;font-weight:600}
.u-retirement-sections-PageHeader-4{font-family:${F.serif};font-weight:600;font-size:clamp(30px,4.4vw,46px);margin:6px 0 0;line-height:1.06;letter-spacing:-.02em}
.u-retirement-sections-PageHeader-5{font-style:italic;color:${C.goldInk}}
.u-retirement-sections-PageHeader-6{color:${C.sub};margin:8px 0 0;max-width:560px;font-size:14.5px;line-height:1.5}
.u-retirement-sections-PageHeader-7{display:flex;gap:10px;flex-wrap:wrap}
.u-retirement-sections-PageHeader-8{position:relative}
.u-retirement-sections-PageHeader-9{background:transparent;border:1px solid ${C.controlEdge};color:${C.ink};border-radius:8px;padding:9px 14px;cursor:pointer;font-family:${F.sans};font-size:13px;white-space:nowrap}
.u-retirement-sections-PageHeader-10{position:absolute;right:0;top:calc(100% + 6px);background:${C.panel};border:1px solid ${C.controlEdge};border-radius:14px;padding:6px;min-width:215px;z-index:40;box-shadow:${C.menuShadow}}

/* retirement/sections/PersonCard.jsx */
.u-retirement-sections-PersonCard-1{display:flex;align-items:center;gap:9px;margin-bottom:14px}
.u-retirement-sections-PersonCard-2{width:9px;height:9px;border-radius:50%;flex-shrink:0}
.u-retirement-sections-PersonCard-3{font-family:${F.serif};font-size:17px;color:${C.ink};font-weight:600}
.u-retirement-sections-PersonCard-4{width:100%;box-sizing:border-box;background:${C.bg};border:1px solid ${C.controlEdge};border-radius:8px;padding:10px 12px;color:${C.ink};font-family:${F.sans};font-size:14px;margin-bottom:18px}
.u-retirement-sections-PersonCard-5{margin-bottom:18px}
.u-retirement-sections-PersonCard-6{margin-top:-12px;margin-bottom:16px}
.u-retirement-sections-PersonCard-7{background:transparent;border:none;padding:0;color:${C.goldInk};cursor:pointer;font-family:${F.sans};font-size:12px;text-decoration:underline;text-align:left}
.u-retirement-sections-PersonCard-rule55{margin:-6px 0 12px;font-family:${F.sans};font-size:12px;line-height:1.45;color:${C.warnInk}}
.u-retirement-sections-PersonCard-8{height:1px;background:${C.panelEdge};margin:2px 0 6px}
.u-retirement-sections-PersonCard-9{font-family:${F.sans};font-size:12px;color:${C.sub};letter-spacing:.08em;text-transform:uppercase;font-weight:600;margin-bottom:12px}
.u-retirement-sections-PersonCard-10{font-size:12px;color:${C.sub};font-family:${F.sans};margin-bottom:8px}
.def-echo{display:flex;align-items:baseline;justify-content:space-between;gap:8px;margin:-8px 0 12px;font-size:12px;color:${C.sub};font-family:${F.sans};line-height:1.45;flex-wrap:wrap}
@media (pointer: coarse){.def-echo{margin-top:2px}}
.def-max-btn{background:transparent;border:none;color:${C.goldInk};cursor:pointer;font-family:${F.sans};font-size:12px;font-weight:600;text-decoration:underline;padding:0;white-space:nowrap}
.u-retirement-sections-PersonCard-11{font-size:12px;color:${C.sub};font-family:${F.sans};margin:0 0 8px 40px;line-height:1.45}
.u-retirement-sections-PersonCard-12{font-family:${F.mono};color:${C.ink}}
.setup-toggle{width:100%;display:flex;align-items:center;justify-content:space-between;gap:10px;background:transparent;border:none;cursor:pointer;padding:2px 0 6px;margin-bottom:2px;text-align:left;font-family:${F.sans};font-size:12px;color:${C.sub};letter-spacing:.08em;text-transform:uppercase;font-weight:600}
.setup-toggle.static{cursor:default;pointer-events:none}
#controls.ret-aside .u-ui-1{margin-bottom:16px}
#controls.ret-aside .u-ui-2,#controls.ret-aside .u-ui-9{margin-bottom:6px}
/* In a narrow card a long hint drops to its own line under the label instead of squeezing the label onto two */
#controls.ret-aside .u-ui-9{flex-wrap:wrap;row-gap:0}
#controls.ret-aside .u-ui-9 > .u-ui-10{margin-left:auto}
.chart-jump + .u-Retirement-5{margin-left:0}
.setup-label{display:flex;align-items:center;gap:9px}
.setup-dot{width:9px;height:9px;border-radius:50%;flex-shrink:0}
.setup-sum{white-space:nowrap;display:flex;align-items:center;gap:6px;letter-spacing:0;text-transform:none;font-weight:400}
.setup-sum strong{color:${C.ink};font-weight:600;font-size:13px}
.setup-sum-text{display:flex;flex-direction:column;align-items:flex-end;line-height:1.3}
.setup-sum small{font-size:11.5px;color:${C.sub};font-weight:400}
.setup-toggle.nested{text-transform:none;letter-spacing:0;font-size:13px;font-weight:500;color:${C.ink};padding:4px 0 8px}
.setup-toggle.nested .setup-sum strong{font-weight:500;color:${C.sub};font-size:12px}
/* A nested row's summary sits beside its label when it fits and wraps to its own line when it does not, so nothing is cut off. The chevron stays at the top right. */
.setup-toggle.nested{position:relative;flex-wrap:wrap;column-gap:10px;row-gap:0;padding-right:24px}
.setup-toggle.nested .setup-label{white-space:nowrap;flex-shrink:0}
.setup-toggle.nested .setup-sum{display:contents}
.setup-toggle.nested .setup-sum-text{margin-left:auto;align-items:flex-end;text-align:right;max-width:100%}
.setup-toggle.nested .setup-sum strong{white-space:normal;overflow-wrap:anywhere}
.setup-toggle.nested .setup-sum svg{position:absolute;right:0;top:6px}
.u-retirement-sections-PersonCard-15{display:flex;align-items:flex-start;gap:8px;margin:0 0 14px;font-size:12px;color:${C.sub};font-family:${F.sans};line-height:1.45;cursor:pointer}
.u-retirement-sections-PersonCard-16{margin:-6px 0 18px}
.u-retirement-sections-PersonCard-17{font-size:12px;font-family:${F.sans};margin-top:6px;line-height:1.45}
.u-retirement-sections-PersonCard-18{font-size:12px;color:${C.sub};font-family:${F.sans};margin:-12px 0 14px;line-height:1.45}
.u-retirement-sections-PersonCard-19{color:${C.ink};font-family:${F.mono}}
.u-retirement-sections-PersonCard-20{height:1px;background:${C.panelEdge};margin:2px 0 6px}
.u-retirement-sections-PersonCard-25{margin-top:14px}
.u-retirement-sections-PersonCard-26{height:14px}
.u-retirement-sections-PersonCard-27{font-size:12px;color:${C.sub};font-family:${F.sans};line-height:1.5;margin-bottom:14px}
.u-retirement-sections-PersonCard-28{font-size:12px;color:${C.sub};font-family:${F.sans};line-height:1.5;margin:-8px 0 16px}
.u-retirement-sections-PersonCard-29{display:flex;align-items:center;gap:8px;font-size:12.5px;color:${C.sub};font-family:${F.sans};cursor:pointer}

/* retirement/sections/ResultCard.jsx */
.u-retirement-sections-ResultCard-1{background:${C.panel};border:1px solid ${C.panelEdge};border-radius:14px;padding:22px 10px 14px}
.u-retirement-sections-ResultCard-2{padding:0 10px 14px}
.u-retirement-sections-ResultCard-3{margin-bottom:10px;display:flex;align-items:center;gap:8px;flex-wrap:wrap}
.u-retirement-sections-ResultCard-4{font-family:${F.sans};font-size:12px;color:${C.goldInk};background:${C.goldTint};border:1px solid ${C.gold};border-radius:999px;padding:2px 10px;white-space:nowrap;font-weight:600}
.u-retirement-sections-ResultCard-5{font-family:${F.sans};font-size:12px;color:${C.sub}}
.u-retirement-sections-ResultCard-6{font-family:${F.sans};font-size:clamp(32px, 7vw, 48px);font-weight:600;color:${C.ink};letter-spacing:-.02em;line-height:1;font-variant-numeric:tabular-nums}
.u-retirement-sections-ResultCard-7{margin-top:8px;font-family:${F.sans};font-size:14px;color:${C.sub};transition:opacity .2s}
.u-retirement-sections-ResultCard-8{font-weight:700}
.u-retirement-sections-ResultCard-9{margin-top:10px;padding:9px 12px;border-radius:14px;background:${C.goldTint};border:1px solid ${C.warn};font-family:${F.sans};font-size:12.5px;color:${C.ink};line-height:1.45;display:flex;align-items:flex-start;gap:12px}
.u-retirement-sections-ResultCard-10{flex:1}
.u-retirement-sections-ResultCard-11{flex-shrink:0;background:transparent;border:none;color:${C.goldInk};cursor:pointer;font-family:${F.sans};font-size:12.5px;font-weight:600;text-decoration:underline;padding:0}
.u-retirement-sections-ResultCard-12{margin-top:12px}
.u-retirement-sections-ResultCard-13{display:flex;justify-content:space-between;align-items:baseline;font-family:${F.sans};font-size:12.5px;color:${C.sub};margin-bottom:6px;gap:4px 8px;flex-wrap:wrap}
.u-retirement-sections-ResultCard-14{font-family:${F.mono}}
.u-retirement-sections-ResultCard-16{position:relative;transition:opacity .2s}
.u-retirement-sections-ResultCard-17{height:6px;background:${C.bg};border:1px solid ${C.panelEdge};border-radius:999px;overflow:hidden}
.u-retirement-sections-ResultCard-18{height:100%;border-radius:999px;transition:width .3s}
.u-retirement-sections-ResultCard-19{position:absolute;top:-3px;width:2px;height:14px;margin-left:-1px;background:${C.ink};opacity:0.55;border-radius:1px}
.u-retirement-sections-ResultCard-22{margin:14px 10px 2px;padding:12px 0 2px;border-top:1px solid ${C.panelEdge};display:flex;gap:8px 14px;align-items:center;flex-wrap:wrap}
.u-retirement-sections-ResultCard-23{color:${C.goldInk};font-size:10px;line-height:2;align-self:flex-start;flex-shrink:0}
.u-retirement-sections-ResultCard-24{margin:0;font-size:13.5px;color:${C.ink};line-height:1.5;flex:1 1 220px;min-width:0}
.already-retired-link{align-self:flex-start;background:transparent;border:1px solid ${C.controlEdge};border-radius:8px;padding:5px 10px;margin:0 0 12px;color:${C.ink};cursor:pointer;font-family:${F.sans};font-size:12.5px;font-weight:500}
.already-retired-link:hover{background:${C.neutralTint}}
.quiet-link{background:transparent;border:none;padding:0;color:${C.goldInk};cursor:pointer;font-family:${F.sans};font-size:12.5px;font-weight:600;text-decoration:underline;white-space:nowrap}
.insight-quiet{border-top-color:transparent;padding-top:0}
/* "Edit" is drawn by CSS so it stays out of the row's name, which already says what the row is. */
.setup-edit::after{content:"Edit";font-size:12px;font-weight:500;text-decoration:underline;color:${C.goldInk}}
@media (min-width:881px){.ret-nudge.mobile-only{display:none}}
.ret-nudge{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-top:8px;font-family:${F.sans};font-size:12.5px;color:${C.sub};line-height:1.5}
.ret-nudge p{margin:0}
.ret-nudge strong{color:${C.ink};font-weight:600}
.ret-nudge-link{background:none;border:none;padding:0;cursor:pointer;font:inherit;font-weight:600;color:${C.goldInk};text-decoration:underline}
.ret-nudge-x{flex-shrink:0;min-width:24px;background:none;border:none;cursor:pointer;color:${C.sub};font-size:16px;line-height:1;padding:4px 6px}
.insight-quiet .u-retirement-sections-ResultCard-23{display:none}
.insight-quiet .u-retirement-sections-ResultCard-24{font-size:12.5px;color:${C.sub}}
.insight-quiet .u-retirement-sections-ResultCard-24 strong{color:${C.ink};font-weight:600}
.u-retirement-sections-ResultCard-25{flex-shrink:0;background:${C.goldTint};border:1px solid ${C.gold};border-radius:8px;padding:5px 12px;color:${C.goldInk};cursor:pointer;font-family:${F.sans};font-size:12px;font-weight:600;white-space:nowrap}
.u-retirement-sections-ResultCard-26{display:flex;gap:18px;padding:12px 10px 0;font-size:13px;font-family:${F.sans};flex-wrap:wrap}
.ret-breakdown{padding:8px 10px 0;font-size:12.5px;color:${C.sub};font-family:${F.sans};line-height:1.5}
.ret-breakdown-toggle{background:transparent;border:none;padding:0;margin-left:4px;color:${C.goldInk};font:inherit;font-weight:500;text-decoration:underline;text-underline-offset:2px;cursor:pointer}
.ret-breakdown-list{list-style:none;margin:8px 0 0;padding:8px 0 0;border-top:1px solid ${C.panelEdge};max-width:300px}
.ret-breakdown-list li{display:flex;justify-content:space-between;gap:12px;padding:2px 0}
.ret-breakdown-num{color:${C.ink};font-family:${F.mono};font-weight:600;font-variant-numeric:tabular-nums}
.u-retirement-sections-ResultCard-27{color:${C.sub}}
.u-retirement-sections-ResultCard-28{font-size:12px;color:${C.sub};font-family:${F.sans};padding:8px 10px 0;line-height:1.5}
.u-retirement-sections-ResultCard-29{font-size:12px;color:${C.sub};font-family:${F.sans};padding:8px 10px 0}
.u-retirement-sections-ResultCard-30{font-size:12px;color:${C.goldInk};font-family:${F.sans};padding:8px 10px 0;line-height:1.5}

/* Retirement.jsx */
.u-Retirement-1{color:${C.sub}}
.u-Retirement-2{position:fixed;top:0;left:0;right:0;z-index:50;transition:transform .28s cubic-bezier(.4,0,.2,1);background:${C.barBg};backdrop-filter:blur(14px);border-bottom:1px solid ${C.panelEdge}}
.u-Retirement-3{max-width:1180px;margin:0 auto;padding:11px clamp(16px,4vw,52px);display:flex;align-items:center;gap:16px;flex-wrap:wrap;font-family:${F.sans};font-size:13px}
.u-Retirement-4{color:${C.goldInk};font-weight:600}
.u-Retirement-5{margin-left:auto;color:${C.sub};text-decoration:none;border:1px solid ${C.panelEdge};border-radius:8px;padding:5px 12px;font-size:12px;white-space:nowrap}
.u-Retirement-6{max-width:1180px;margin:0 auto}
.u-Retirement-7{display:grid;grid-template-columns:340px 1fr;gap:24px;align-items:start}
.u-Retirement-8{min-width:0}
.u-Retirement-9{text-decoration:none;margin-bottom:14px;padding:9px 14px;border-radius:8px;border:1.5px solid ${C.gold};background:${C.goldTint};align-items:center;justify-content:space-between;gap:12px}
.u-Retirement-10{color:${C.ink};font-family:${F.sans};font-size:13.5px;font-weight:600}
.u-Retirement-11{color:${C.goldInk};font-size:18px;font-weight:700;flex-shrink:0}
.u-Retirement-12{display:flex;align-items:center;gap:10px;margin-bottom:12px;flex-wrap:wrap}
.u-Retirement-13{font-size:12.5px;color:${C.sub};font-family:${F.sans};font-weight:500}
.u-Retirement-14{display:flex;align-items:center;gap:6px;margin-bottom:14px;flex-wrap:wrap;font-size:12.5px;color:${C.sub};font-family:${F.sans}}
.u-Retirement-15{color:${C.ink};font-weight:600}
.u-Retirement-16{background:transparent;border:none;color:${C.goldInk};cursor:pointer;font-family:${F.sans};font-size:12.5px;text-decoration:underline;padding:0;margin-left:2px}
.u-Retirement-17{margin-top:12px;font-size:12px;color:${C.sub};font-family:${F.sans};line-height:1.5;padding:0 2px}
.u-Retirement-18{color:${C.goldInk};text-decoration:none}
.u-Retirement-19{margin-top:8px;font-size:12.5px;color:${C.sub};font-family:${F.sans};line-height:1.55;padding:0 2px}
.u-Retirement-20{cursor:pointer;color:${C.goldInk};display:inline-flex;align-items:center;gap:6px;font-weight:600}
.u-Retirement-21{margin-top:8px;max-width:760px}
.u-Retirement-22{margin:0 0 8px}
.u-Retirement-23{color:${C.ink}}
.u-Retirement-24{margin:0}

/* RetirementPrint.jsx */
.u-RetirementPrint-1{display:flex;justify-content:space-between;gap:10px;font-size:8.5pt}
.u-RetirementPrint-2{font-weight:600;text-align:right}
.u-RetirementPrint-3{font-size:9pt;line-height:1.35}
.u-RetirementPrint-4{display:flex;justify-content:space-between;align-items:flex-end;padding-bottom:8px}
.u-RetirementPrint-5{font-size:8.5pt;font-weight:700;letter-spacing:.12em}
.u-RetirementPrint-6{font-size:21pt;font-weight:700;line-height:1.1;margin-top:2px}
.u-RetirementPrint-7{text-align:right;font-size:8.5pt}
.u-RetirementPrint-8{font-size:26pt;font-weight:700;line-height:1}
.u-RetirementPrint-9{font-size:8pt;margin-top:4px}
.u-RetirementPrint-10{flex:1;font-size:8.5pt}
.u-RetirementPrint-11{font-weight:700}
.u-RetirementPrint-12{margin-top:2px}
.u-RetirementPrint-13{margin-top:7px}
.u-RetirementPrint-14{display:flex;justify-content:space-between;margin-bottom:3px}
.u-RetirementPrint-15{position:relative;height:7px;background:${P.track};border-radius:4px;overflow:hidden}
.u-RetirementPrint-16{height:100%}
.u-RetirementPrint-17{position:absolute;top:0;bottom:0;width:1.5px}
.u-RetirementPrint-18{font-size:8.5pt;font-weight:600;margin:-6px 0 8px}
.u-RetirementPrint-19{break-inside:avoid;margin-bottom:12px}
.u-RetirementPrint-20{display:flex;flex-wrap:wrap;gap:4px 18px;font-size:8.5pt;margin-bottom:2px}
.u-RetirementPrint-21{display:inline-flex;align-items:center;gap:6px}
.u-RetirementPrint-22{width:10px;height:10px;border-radius:2px}
.u-RetirementPrint-23{break-inside:avoid;margin-bottom:9px}
.u-RetirementPrint-24{font-size:11.5pt;font-weight:700;margin-bottom:4px}
.u-RetirementPrint-25{width:100%;border-collapse:collapse}
.u-RetirementPrint-26{font-weight:400}
.u-RetirementPrint-27{font-size:7.5pt;margin-top:4px}
.u-RetirementPrint-28{break-inside:avoid;display:grid;gap:0 22px;margin-bottom:10px}
.u-RetirementPrint-29{font-size:11.5pt;font-weight:700;margin-bottom:3px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.u-RetirementPrint-30{font-size:11.5pt;font-weight:700;margin-bottom:3px}
.u-RetirementPrint-31{font-size:7.5pt;margin-bottom:8px}
.u-RetirementPrint-32{display:flex;align-items:center;gap:14px;padding-top:9px;break-inside:avoid}
.u-RetirementPrint-33{flex:none;background:${P.paper}}
.u-RetirementPrint-34{font-size:7.5pt;line-height:1.45}
.u-RetirementPrint-35{font-weight:600;font-size:8.5pt;margin-bottom:2px}
.u-RetirementPrint-36{margin-top:3px}
`;
}

