import React from "react";
import { createRoot } from "react-dom/client";
import { App } from "./App";
import { SiteLanguageProvider } from "./lib/siteLanguage";
import "./styles.css";
import "./page-language.css";
import "./mobile.css";
import "./mobile-public.css";

createRoot(document.getElementById("root") as HTMLElement).render(
  <React.StrictMode>
    <SiteLanguageProvider><App /></SiteLanguageProvider>
  </React.StrictMode>
);
