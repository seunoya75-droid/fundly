import React from "react";
import ReactDOM from "react-dom/client";
import App from "./App.jsx";

// Note: no './index.css' or './App.css' import — this app styles itself
// entirely through inline styles and an injected <style> tag, so the Vite
// demo stylesheets are intentionally omitted to avoid conflicts.

ReactDOM.createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
