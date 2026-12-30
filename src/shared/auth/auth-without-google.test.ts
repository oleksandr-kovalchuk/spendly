import { afterAll, expect, test, vi } from "vitest";

const ORIGIN = "http://localhost:3000";

afterAll(() => {
  vi.unstubAllEnvs();
});

// As on Vercel previews
async function loadAuthWithoutGoogle() {
  vi.stubEnv("GOOGLE_CLIENT_ID", "");
  vi.stubEnv("GOOGLE_CLIENT_SECRET", "");
  vi.resetModules();
  return import("./auth");
}

// The fresh import takes about 5 s under the full suite
test(
  "without Google keys, Google sign-in is off and its route refuses to start",
  {
    timeout: 20_000,
  },
  async () => {
    const { auth, isGoogleSignInEnabled } = await loadAuthWithoutGoogle();

    const response = await auth.handler(
      new Request(`${ORIGIN}/api/auth/sign-in/social`, {
        method: "POST",
        headers: { "content-type": "application/json", origin: ORIGIN, "x-real-ip": "10.0.0.1" },
        body: JSON.stringify({ provider: "google", callbackURL: "/en" }),
      }),
    );

    expect(isGoogleSignInEnabled).toBe(false);
    expect(response.status).toBe(404);
  },
);
