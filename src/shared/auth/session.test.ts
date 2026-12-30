import { beforeEach, describe, expect, test, vi } from "vitest";

import { logger } from "@/shared/lib/logger";

import { authedAction, UNAUTHORIZED_ERROR, UNKNOWN_ERROR } from "./authed-action";
import { getCurrentUser, requireUser } from "./session";
import { createUser } from "./test-user";

const { requestHeaders } = vi.hoisted(() => ({ requestHeaders: { current: new Headers() } }));
vi.mock("next/headers", () => ({ headers: () => Promise.resolve(requestHeaders.current) }));
// Throws outside a Next request
vi.mock("next-intl/server", () => ({ getLocale: () => Promise.resolve("uk") }));

beforeEach(() => {
  vi.restoreAllMocks();
  requestHeaders.current = new Headers();
});

describe("getCurrentUser", () => {
  test("is null without a session cookie", async () => {
    expect(await getCurrentUser()).toBeNull();
  });

  test("is null for a cookie that is not a session", async () => {
    requestHeaders.current = new Headers({ cookie: "better-auth.session_token=forged.value" });

    expect(await getCurrentUser()).toBeNull();
  });

  test("returns only the id and email of the signed-in user", async () => {
    const { id, email, cookie } = await createUser();
    requestHeaders.current = new Headers({ cookie });

    expect(await getCurrentUser()).toEqual({ id, email });
  });
});

describe("authedAction", () => {
  test("rejects a request without a session and never runs the action", async () => {
    const run = vi.fn(() => Promise.resolve("done"));
    const action = authedAction.action(run);

    const result = await action();

    expect(result.serverError).toBe(UNAUTHORIZED_ERROR);
    expect(result.data).toBeUndefined();
    expect(run).not.toHaveBeenCalled();
  });

  test("runs the action with the user from the session", async () => {
    const { email, cookie } = await createUser();
    requestHeaders.current = new Headers({ cookie });

    const result = await authedAction.action(({ ctx }) => Promise.resolve(ctx.user.email))();

    expect(result.data).toBe(email);
  });

  test("answers an unexpected error with a code and logs the error", async () => {
    const log = vi.spyOn(logger, "error").mockImplementation(() => {});
    const error = new Error("the database is down");
    const { cookie } = await createUser();
    requestHeaders.current = new Headers({ cookie });

    const result = await authedAction.action(() => Promise.reject(error))();

    expect(result.serverError).toBe(UNKNOWN_ERROR);
    expect(log).toHaveBeenCalledExactlyOnceWith({ err: error }, "A Server Action failed");
  });
});

describe("requireUser", () => {
  test("returns the signed-in user", async () => {
    const { id, email, cookie } = await createUser();
    requestHeaders.current = new Headers({ cookie });

    expect(await requireUser()).toEqual({ id, email });
  });

  test("without a session, sends to the sign-in page in the page's language", async () => {
    // redirect() throws an error whose digest holds the target
    await expect(requireUser()).rejects.toMatchObject({
      digest: expect.stringContaining(";/uk/sign-in;"),
    });
  });
});
