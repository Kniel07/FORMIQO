import type { CapacitorConfig } from '@capacitor/cli';

// Wraps the built web app (dist/) as a native Android app.
const config: CapacitorConfig = {
  appId: 'com.formiqo.costing',
  appName: 'Formiqo',
  webDir: 'dist',
};

export default config;
