// Page-wide CSS, followed by the shared and per-planner sheets.
import { sharedCss } from "./shared.css.js";
import { collegeCss } from "./college.css.js";
import { retirementCss } from "./retirement.css.js";

export function buildBaseCss(C, F, print) {
  return `
        html { scroll-behavior: smooth; overflow-x: clip; }
        body { overflow-x: clip; }
        .sr-only { position: absolute; width: 1px; height: 1px; padding: 0; margin: -1px; overflow: hidden; clip: rect(0,0,0,0); white-space: nowrap; border: 0; }
        .chart-wrap:focus-visible { outline: 2px solid ${C.goldInk}; outline-offset: 4px; border-radius: 8px; }
        nav a { transition: color .15s; }
        nav a:hover { color: ${C.ink} !important; }
        a[href="#controls"]:hover { color: ${C.ink} !important; border-color: ${C.gold} !important; }
        a[href^="mailto"]:hover { text-decoration: underline !important; }
        .app-root { overflow-wrap: anywhere; }
        input[type=range]{ -webkit-appearance:none; height:4px; background:linear-gradient(to right, var(--thumb,${C.gold}) 0 var(--pct,0%), ${C.controlEdge} var(--pct,0%) 100%); border-radius:999px; }
        input[type=range]::-webkit-slider-thumb{ -webkit-appearance:none; width:18px; height:18px; border-radius:50%; background:var(--thumb,${C.gold}); border:3px solid ${C.bg}; box-shadow:0 0 0 1px var(--thumb,${C.gold}); cursor:pointer; }
        .panel-card { box-shadow: ${C.cardShadow}; }
        @media (hover: hover) {
          .theme-btn:hover { background: ${C.bg} !important; border-color: ${C.gold} !important; color: ${C.goldInk} !important; }
          .menu-item:hover { background: ${C.bg} !important; }
          .panel-head:hover { opacity: 0.88; }
        }
        .chart-wrap { height: 468px; }
        @media (min-width: 881px) and (max-height: 1040px){ .chart-wrap { height: clamp(290px, calc(100vh - 610px), 468px); } }
        @media (max-width: 600px) { nav.tapnav { gap: 12px !important; } }
        @media (pointer: coarse) {
          .tap { display: inline-flex; align-items: center; min-height: 44px; padding-left: 8px; padding-right: 8px; box-sizing: border-box; }
          .tap-ctrl, .theme-btn, .basis-opt, [role="tab"], summary, .panel-head { min-height: 44px !important; box-sizing: border-box; }
          .theme-btn { width: 44px !important; height: 44px !important; }
          /* Typed fields and menus reach 44px too (they measured 39-41px). The currency box is sized by its wrapper. */
          select, input[type="text"]:not(.u-ui-13), input[type="number"], .u-ui-11 { min-height: 44px; box-sizing: border-box; }
          .m-banner { min-height: 44px; box-sizing: border-box; }
          /* Sliders: the touch target is the thumb. Enlarge it to 28px (above WCAG 2.5.8's 24px) in a matching 28px block box with the 4px track as a background strip. The margins put the track where it was (centre 22px below a label row, 14px below a currency box, 21px below the aid slider), so the box never reaches the typed number above it; collapsing with neighbouring margins can shift later content by a few pixels. */
          input[type=range] { display: block; height: 28px; margin: 0 0 -7px; background: linear-gradient(to right, var(--thumb,${C.gold}) 0 var(--pct,0%), ${C.controlEdge} var(--pct,0%) 100%) center / 100% 4px no-repeat; }
          input[type=range].u-ui-7 { margin-top: 8px; }
          .u-ui-14 { margin-top: 0 !important; }
          #expected-aid { margin-top: 7px; }
          input[type=range]::-webkit-slider-thumb { width: 28px; height: 28px; box-sizing: border-box; }
          input[type="number"].u-college-sections-AssumptionsCard-24 { width: 80px; }
          .tap-inline { display: inline-flex; align-items: center; min-height: 44px; min-width: 44px; justify-content: center; margin: -10px -8px !important; padding: 10px 8px !important; box-sizing: border-box; vertical-align: baseline; }
          /* Sources and guides: the same run-in list, but each link is a 44px-tall flex item that wraps like text. The loose text between links (the · separators) is hidden because each link is its own padded, underlined box. */
          /* A .tap-inline link at the very end of a block would reach into the control below it; leave room so its 44px box never does. */
          .tap-tail { padding-bottom: 14px !important; }
          .src-list { display: flex; flex-wrap: wrap; justify-content: center; align-items: center; font-size: 0 !important; line-height: 0 !important; }
          .src-list .src-label { font-size: 12px; line-height: 1.4; padding-right: 4px; }
          .src-list a { display: inline-flex; align-items: center; min-height: 44px; padding: 0 6px; font-size: 12px; line-height: 1.4; box-sizing: border-box; }
          nav.tapnav { gap: 0 !important; } nav.tapnav .tap { padding-left: 6px; padding-right: 6px; }
        }
        .num-edit{ font: inherit; color: inherit; background: transparent; border: none; border-bottom: 1px dashed ${C.controlEdge}; padding: 0 1px; margin: 0; text-align: right; outline: none; border-radius: 0; }
        .num-edit:hover:not(:disabled){ border-bottom-color: currentColor; }
        .num-edit:focus{ border-bottom: 1px solid ${C.goldInk}; }
        /* Touch: a real 44x44 box. Negative block margin keeps the row height, and the dashed underline is redrawn as a background so it stays where it was. */
        @media (pointer: coarse){
          .num-edit{ box-sizing: border-box; min-height: 44px; min-width: 44px; margin: -6px 0; border-bottom: none; --ul: ${C.controlEdge}; background: repeating-linear-gradient(90deg, var(--ul) 0 3px, transparent 3px 5px) 0 calc(100% - 6px) / 100% 1px no-repeat; }
          .num-edit:hover:not(:disabled){ --ul: currentColor; }
          .num-edit:focus{ border-bottom: none; background: linear-gradient(${C.goldInk}, ${C.goldInk}) 0 calc(100% - 6px) / 100% 1px no-repeat; }
        }
        @media (hover: hover) and (pointer: fine) {
          .src-list a { display: inline-flex; align-items: center; min-height: 26px; }
        }
        @media (max-width: 880px){ .grid{ grid-template-columns: 1fr !important; } .grid aside{ position: static !important; order: 2; } .grid main{ order: 1; } .chart-wrap { height: 340px; } .basis-toggle{ display: flex !important; width: 100% !important; } .basis-opt{ flex: 1; padding: 10px 8px !important; } .basis-lead{ width: 100%; } }
        @media print {
          @page { size: letter; margin: 0; } /* 0 margin hides the browser's own date/URL header+footer; spacing comes from .print-report padding */
          html, body { background: #fff !important; }
          .screen-view, .no-print { display: none !important; }
          .app-root { background: #fff !important; background-image: none !important; padding: 0 !important; min-height: 0 !important; }
          .print-report { display: block !important; padding: 7mm 8mm; box-sizing: border-box; }
        }
        .print-report { display: none; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
        .mobile-only { display: none; }
        .m-quick { width: 100%; }
        @media (max-width: 880px){ .mobile-only { display: flex; } }
        /* Desktop: the sticky controls column scrolls on its own, below the summary bar when it shows, with a subtle bottom scroll fade. */
        @media (min-width: 881px){
          /* A couple's Setup (two people) is too long to pin: it flows with the page instead of scrolling inside itself. The summary bar keeps the result in view. One person stays pinned. */
          aside#controls.ret-aside.ret-flow { position: static !important; max-height: none; overflow: visible; mask-image: none; -webkit-mask-image: none; }
          aside#controls { box-sizing: border-box; max-height: calc(100vh - var(--aside-top, 20px) - 20px); overflow-y: auto; overscroll-behavior: contain; scrollbar-width: thin; scrollbar-color: ${C.controlEdge} transparent; mask-image: linear-gradient(to bottom, #000 0, #000 calc(100% - 20px), rgba(0,0,0,.55) 100%); -webkit-mask-image: linear-gradient(to bottom, #000 0, #000 calc(100% - 20px), rgba(0,0,0,.55) 100%); }
          aside#controls::-webkit-scrollbar { width: 6px; }
          aside#controls::-webkit-scrollbar-track { background: transparent; margin: 12px 0; }
          aside#controls::-webkit-scrollbar-thumb { background: ${C.controlEdge}; border-radius: 999px; }
        }
        @media (forced-colors: active) {
          [aria-checked="true"], [aria-pressed="true"], [aria-selected="true"] { border: 2px solid Highlight !important; forced-color-adjust: auto; }
          .sw-track { border: 1px solid CanvasText !important; }
          .sw-knob { border: 2px solid CanvasText !important; }
        }
        /* The dollars toggle and the "Assuming" line share a row in both planners, stacked when there is no room. */
        .basis-assume{ display: flex; align-items: center; justify-content: space-between; gap: 6px 24px; flex-wrap: wrap; margin-bottom: 12px; }
        .basis-assume > :first-child, .basis-assume > :last-child{ margin-bottom: 0; }
        @media (max-width: 880px){ .basis-assume{ display: block; margin-bottom: 0; } .basis-assume > :first-child{ margin-bottom: 12px; } .basis-assume > :last-child{ margin-bottom: 14px; } }
        .hero-links{ display: inline-flex; align-items: center; gap: 14px; flex-wrap: wrap; }
        @keyframes bob { 0%,100%{ transform: translateY(0); } 50%{ transform: translateY(4px); } }
        .bob-arrow { animation: bob 1.3s ease-in-out infinite; }
        @media (prefers-reduced-motion: reduce){ .bob-arrow { animation: none; } html, .app-root *{ scroll-behavior: auto; } }
        :focus-visible { outline: 2px solid ${C.gold}; outline-offset: 2px; border-radius: 6px; }
        input::placeholder { color: ${C.sub}; opacity: 1; }
        input[type=range]:focus-visible { outline-offset: 6px; }
        .seg-btn:hover { color: ${C.ink} !important; }
        .goal-card { transition: background .15s, color .15s, box-shadow .15s; }
        .goal-card:not([aria-checked=true]):hover { color: ${C.ink} !important; }
        .show-narrow { display: none; }
        .head-actions { display: flex; flex-direction: column; align-items: flex-end; gap: 7px; flex-shrink: 0; }
        @media (max-width: 880px){ .head-actions { align-items: flex-start; width: 100%; } }
        .panel-h { margin: 0; font: inherit; }
        @media (min-width: 881px){ a[href="#controls"].tap { display: none !important; } } /* the controls are already beside the chart */
        .stat-strip { display: grid; grid-template-columns: repeat(auto-fit, minmax(145px, 1fr)); gap: 0; margin: 14px 10px 0; padding-top: 12px; border-top: 1px solid ${C.panelEdge}; }
        .stat-strip > div { background: transparent; padding: 2px 14px; border-left: 1px solid ${C.panelEdge}; }
        .stat-strip > div:first-child { padding-left: 0; border-left: none; }
        @media (max-width: 720px){
          .topbar { flex-wrap: wrap; gap: 10px 12px !important; }
          .topbar .brand-link { order: 1; }
          .topbar .nav-sep { display: none !important; }
          .topbar nav.tapnav { order: 2; gap: 14px !important; }
          .topbar .goal-wrap { order: 3; width: 100%; }
          .goal-grid { display: flex !important; width: 100%; }
          .goal-card { flex: 1; justify-content: center; padding: 8px 10px !important; }
        }
        @media (max-width: 600px){
          .hide-narrow{ display: none !important; }
          .basis-toggle{ display: flex !important; } .basis-opt{ flex: 1; padding: 6px 8px !important; }
          /* First screen on a phone: get to the hero number without scrolling past a wall of explanation. */
          .topbar{ margin-bottom: 10px !important; }
          .m-head{ margin-bottom: 10px !important; gap: 8px !important; }
          .m-title{ font-size: 25px !important; line-height: 1.12 !important; margin-top: 0 !important; }
          .m-banner{ margin-bottom: 8px !important; padding: 8px 12px !important; }
          .m-basis{ margin-bottom: 6px !important; }
          .m-head > div:last-child{ margin-top: 0 !important; }
          .head-actions{ flex-direction: row !important; align-items: center !important; justify-content: space-between; gap: 8px !important; }
          .stat-strip{ grid-template-columns: repeat(auto-fit, minmax(96px, 1fr)) !important; margin: 12px 10px 0 !important; }
          .stat-strip > div{ padding: 2px 8px !important; }
          .stat-strip > div:first-child{ padding-left: 0 !important; }
          .stat-strip .stat-label{ font-size: 12px !important; letter-spacing: -0.02em !important; }
          .stat-strip .stat-sub{ font-size: 12px !important; line-height: 1.25 !important; }
          .stat-strip .stat-val{ font-size: clamp(12.5px, 3.5vw, 14.5px) !important; }
          .show-narrow{ display: inline !important; }
          .panel-head{ flex-wrap: wrap; row-gap: 6px !important; }
          .panel-sum{ width: 100%; justify-content: space-between; text-align: left !important; }
        }
        @media (max-width: 720px){
          .drop-menu{ right: auto !important; left: 0 !important; }
        }
        @media (max-width: 360px){
          .app-root{ padding-left: 12px !important; padding-right: 12px !important; }
          .grid{ gap: 16px !important; }
          aside#controls, .panel-card{ padding: 16px !important; min-width: 0 !important; }
          .topbar{ gap: 8px !important; }
          .topbar nav.tapnav{ gap: 10px !important; font-size: 12px !important; }
          .stat-strip{ grid-template-columns: 1fr !important; gap: 10px !important; }
          .stat-strip > div{ border-left: none !important; padding: 0 !important; }
          .head-actions > div:first-child{ gap: 8px !important; }
        }
  ${sharedCss(C, F)}${collegeCss(C, F, print)}${retirementCss(C, F, print)}`;
}
