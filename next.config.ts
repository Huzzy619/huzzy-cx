import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: "standalone",
  poweredByHeader: false,
  allowedDevOrigins: ["127.0.0.1"],
  // Keep Next's issues badge from covering Cypress click targets in local E2E.
  devIndicators: false,
  experimental: {
    agentUpgrade: "security",
  },
  async redirects() {
    // The old prototype setup wizard was removed; the Overview checklist is the real setup path.
    return [{ source: "/app/setup", destination: "/app", permanent: false }];
  },
};

export default nextConfig;
