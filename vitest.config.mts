import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: {
    tsconfigPaths: true,
    // Lets tests import server-only modules
    alias: { "server-only": "next/dist/compiled/server-only/empty.js" },
  },
  // Testing Library cleans up only with globals
  test: {
    dir: "src",
    globals: true,
    setupFiles: ["./vitest.setup.ts"],
    globalSetup: ["./vitest.global-setup.ts"],
    // Vitest doesn't load .env
    env: {
      BETTER_AUTH_SECRET: "test-secret-test-secret-test-secret-0123456789",
      BETTER_AUTH_URL: "http://localhost:3000",
      GOOGLE_CLIENT_ID: "test-google-client-id",
      GOOGLE_CLIENT_SECRET: "test-google-client-secret",
      CRON_SECRET: "test-cron-secret-0123456789",
    },
    // It imports "next/server" without the extension Node's ESM needs
    server: { deps: { inline: ["next-intl"] } },
  },
});
