import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Cache Components / PPR buys nothing here: every route in this app reads
  // the Supabase session (cookies()) to scope data to the caller's family,
  // so there is no static shell worth prerendering. Disabled rather than
  // threading Suspense + `use cache: private` through every page.
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
