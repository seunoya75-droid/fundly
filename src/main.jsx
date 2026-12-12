import React from "react";
import ReactDOM from "react-dom/client";
import App from "./App.jsx";

// Self-hosted fonts via Fontsource — bundled into the site, so there is no
// third-party (Google Fonts) request and nothing about the visitor leaves
// their browser. Fraunces (display), Geist (UI/body), IBM Plex Mono (numbers).
import "@fontsource-variable/fraunces/standard.css";
import "@fontsource-variable/fraunces/standard-italic.css";
import "@fontsource-variable/geist/wght.css";
import "@fontsource-variable/geist/wght-italic.css";
import "@fontsource/ibm-plex-mono/400.css";
import "@fontsource/ibm-plex-mono/500.css";
import "@fontsource/ibm-plex-mono/600.css";

// Note: no './index.css' or './App.css' import — this app styles itself
// entirely through inline styles and an injected <style> tag, so the Vite
// demo stylesheets are intentionally omitted to avoid conflicts.

ReactDOM.createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
