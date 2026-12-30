import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Keep the repository's AGENTS.md under manual control.
  outputFileTracingIncludes: { "/*": ["./data/generated/persona/*"] },
  agentRules: false,
  experimental: { agentUpgrade: false },
};

export default nextConfig;
