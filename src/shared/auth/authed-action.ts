import "server-only";

import { createSafeActionClient, returnServerError } from "next-safe-action";

import { logger } from "@/shared/lib/logger";

import { getCurrentUser } from "./session";

export const UNAUTHORIZED_ERROR = "unauthorized";
export const UNKNOWN_ERROR = "unknown";

export const authedAction = createSafeActionClient({
  handleServerError: (error) => {
    logger.error({ err: error }, "A Server Action failed");
    return UNKNOWN_ERROR;
  },
}).use(async ({ next }) => {
  const user = await getCurrentUser();
  if (!user) returnServerError(UNAUTHORIZED_ERROR);

  return next({ ctx: { user } });
});
