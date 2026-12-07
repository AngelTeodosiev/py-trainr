import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { App } from "./App";
import { pythonRunner } from "./features/python/pythonRunner";
import "./index.css";

// Start loading Python immediately; reading and typing stay available meanwhile.
pythonRunner.start();

createRoot(document.getElementById("root") as HTMLElement).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
