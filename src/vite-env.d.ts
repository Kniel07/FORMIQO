/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** Optional URL of the online meralco-rate.json (e.g. GitHub Pages). */
  readonly VITE_RATE_URL?: string;
}

/** App version, injected by vite.config.ts (e.g. "1.0.12" from CI). */
declare const __APP_VERSION__: string;
