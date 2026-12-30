import { DrizzleQueryError } from "drizzle-orm/errors";
import { expect, test } from "vitest";

import { createLogger, withoutQueryValues } from "./logger";

function loggedBy(log: (logger: ReturnType<typeof createLogger>) => void) {
  const lines: string[] = [];
  log(createLogger({ write: (line) => lines.push(line) }));
  const [line = ""] = lines;
  const entry: unknown = JSON.parse(line);

  return { line, entry };
}

test("an error is logged as JSON with its message, code, stack and cause", () => {
  const cause = Object.assign(new Error("connection reset"), { code: "ECONNRESET" });

  const { entry } = loggedBy((logger) => {
    logger.error({ err: new Error("The query failed", { cause }) }, "A Server Action failed");
  });

  expect(entry).toMatchObject({
    msg: "A Server Action failed",
    time: expect.any(Number),
    err: {
      type: "Error",
      message: "The query failed",
      stack: expect.stringContaining("logger.test.ts"),
      cause: { message: "connection reset", code: "ECONNRESET" },
    },
  });
});

test("a failed query is logged without its values", () => {
  const cause = Object.assign(new Error("duplicate key"), { detail: "Key (email)=(a@b.c) exists" });
  const error = new DrizzleQueryError("insert into notes values ($1)", ["Rent\nfor May"], cause);

  const { line, entry } = loggedBy((logger) => {
    logger.error({ err: error }, "A Server Action failed");
  });

  expect(entry).toMatchObject({
    err: {
      message: "Failed query: insert into notes values ($1)",
      stack: expect.stringContaining("logger.test.ts"),
    },
  });
  expect(line).not.toMatch(/Rent|for May|a@b\.c/);
});

test("a message keeps everything but a failed query's values", () => {
  expect(withoutQueryValues("Failed query: select $1\nparams: a@b.c\nx")).toBe(
    "Failed query: select $1",
  );
  expect(withoutQueryValues("User not found")).toBe("User not found");
});
