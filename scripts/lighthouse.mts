// Needs `pnpm build`, `pnpm db:migrate` and Playwright's Chromium
// Knip can't see `lhci` behind `pnpm exec`, so knip.json ignores it
import { spawn, type ChildProcess } from "node:child_process";
import { randomUUID } from "node:crypto";
import { once } from "node:events";
import { mkdtemp, readdir, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { chromium, type BrowserContext } from "@playwright/test";
import { z } from "zod";

// oxlint-disable-next-line node/no-process-env -- the env module would demand unused secrets
const PORT = z.coerce.number().int().positive().default(3210).parse(process.env.PORT);
const BASE_URL = `http://localhost:${PORT}`;
const PUBLIC_PATHS = ["/en/sign-in", "/en/sign-up", "/en/forgot-password", "/en/reset-password"];
const SIGNED_IN_PATHS = ["/en", "/en/transactions", "/en/categories"];
const PASSWORD = "correct horse battery";
const SERVER_START_TIMEOUT_MS = 60_000;
const REQUEST_TIMEOUT_MS = 10_000;
const DEBUGGING_PORT_TIMEOUT_MS = 10_000;
const POLL_INTERVAL_MS = 500;
const REPORTS_DIR = ".lighthouseci";

function run(command: string, args: string[]) {
  const child = spawn(command, args, { stdio: "inherit" });
  return once(child, "exit").then(([code]) => {
    if (code !== 0) throw new Error(`${command} ${args.join(" ")} exited with ${String(code)}`);
  });
}

async function waitForServer() {
  const deadline = Date.now() + SERVER_START_TIMEOUT_MS;
  while (Date.now() < deadline) {
    if (server.exitCode !== null) throw new Error(`The server exited with ${server.exitCode}`);
    const isUp = await fetch(`${BASE_URL}/en/sign-in`, {
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    }).then(
      (response) => response.ok,
      () => false,
    );
    if (isUp) return;
    await new Promise((resolve) => setTimeout(resolve, POLL_INTERVAL_MS));
  }
  throw new Error(`The server didn't start on ${BASE_URL}`);
}

// Chrome sometimes writes its port after Playwright's launch returns
async function waitForDebuggingPort() {
  const deadline = Date.now() + DEBUGGING_PORT_TIMEOUT_MS;
  while (Date.now() < deadline) {
    const contents = await readFile(join(profileDir, "DevToolsActivePort"), "utf8").catch(
      (error: unknown) => {
        if (error instanceof Error && "code" in error && error.code === "ENOENT") return "";
        throw error;
      },
    );
    const [port] = contents.split("\n").filter(Boolean);
    if (port !== undefined) return port;
    await new Promise((resolve) => setTimeout(resolve, POLL_INTERVAL_MS));
  }
  throw new Error("Chrome didn't report its debugging port");
}

// Not Lighthouse's Cookie header: it skips the router's later requests
async function signInNewUser(context: BrowserContext) {
  const email = `lighthouse-${randomUUID()}@example.com`;
  // Better Auth rejects cookies from another origin
  const headers = { Origin: BASE_URL };
  const signUp = await context.request.post(`${BASE_URL}/api/auth/sign-up/email`, {
    headers,
    data: { email, password: PASSWORD, name: "" },
  });
  if (!signUp.ok()) throw new Error(`Sign-up failed with ${signUp.status()}`);

  const signIn = await context.request.post(`${BASE_URL}/api/auth/sign-in/email`, {
    headers,
    data: { email, password: PASSWORD },
  });
  if (!signIn.ok()) throw new Error(`Sign-in failed with ${signIn.status()}`);
}

function collect(paths: string[], debuggingPort: string, isAdditive: boolean) {
  const urls = paths.map((path) => `--url=${BASE_URL}${path}`);
  const additive = isAdditive ? ["--additive"] : [];
  return run("pnpm", [
    "exec",
    "lhci",
    "collect",
    ...urls,
    ...additive,
    `--settings.port=${debuggingPort}`,
  ]);
}

// Without a valid session, sign-in would be measured instead
async function checkNoRedirects() {
  const reports = (await readdir(REPORTS_DIR)).filter((name) => /^lhr-.*\.json$/.test(name));
  for (const name of reports) {
    const report: unknown = JSON.parse(await readFile(join(REPORTS_DIR, name), "utf8"));
    const { requestedUrl, finalDisplayedUrl } = z
      .object({ requestedUrl: z.string(), finalDisplayedUrl: z.string() })
      .parse(report);
    if (requestedUrl !== finalDisplayedUrl) {
      throw new Error(`${requestedUrl} ended on ${finalDisplayedUrl}`);
    }
  }
}

// Own process group: stopping it stops `next` too
const server: ChildProcess = spawn("pnpm", ["start", "--port", String(PORT)], {
  stdio: "inherit",
  detached: true,
});
const profileDir = await mkdtemp(join(tmpdir(), "lighthouse-profile-"));

try {
  await waitForServer();
  // Persistent: Lighthouse opens its pages in the default context
  const context = await chromium.launchPersistentContext(profileDir, {
    channel: "chromium",
    args: ["--remote-debugging-port=0"],
  });
  try {
    const debuggingPort = await waitForDebuggingPort();

    await collect(PUBLIC_PATHS, debuggingPort, false);
    await signInNewUser(context);
    await collect(SIGNED_IN_PATHS, debuggingPort, true);
  } finally {
    await context.close();
  }
  await checkNoRedirects();
  await run("pnpm", ["exec", "lhci", "assert"]);
} finally {
  if (server.pid !== undefined && server.exitCode === null) process.kill(-server.pid);
  await rm(profileDir, { recursive: true, force: true });
}
