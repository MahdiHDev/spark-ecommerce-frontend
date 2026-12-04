import type { NextConfig } from "next";

// Validate environment variables before starting Next.js
import "./src/lib/env";

const nextConfig: NextConfig = {
    /* config options here */
    experimental: {
        agentFeedback: true,
        serverActions: {
            bodySizeLimit: "5mb",
        },
    },
    cacheComponents: true,
    partialPrefetching: true,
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
