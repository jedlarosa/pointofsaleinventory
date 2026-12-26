import type { CapacitorConfig } from "@capacitor/cli";

const config: CapacitorConfig = {
  appId: "tech.cyberwrath.pos",
  appName: "CyberWrath POS",
  // Must match the Next.js static export directory (`output: "export"`).
  webDir: "out",
  server: {
    // Allow HTTP connections to local/LAN Laravel API during development & local branch setups.
    cleartext: true,
  },
};

export default config;
