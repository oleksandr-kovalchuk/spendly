import { createEnv } from "@t3-oss/env-nextjs";
import { z } from "zod";

export const env = createEnv({
  server: {
    DATABASE_URL: z.url(),
    BETTER_AUTH_SECRET: z.string().min(32),
    BETTER_AUTH_URL: z.url().optional(),
    VERCEL_URL: z.string().optional(),
    VERCEL_BRANCH_URL: z.string().optional(),
    // The production domain, on previews too
    VERCEL_PROJECT_PRODUCTION_URL: z.string().optional(),
    GOOGLE_CLIENT_ID: z.string().optional(),
    GOOGLE_CLIENT_SECRET: z.string().optional(),
    RESEND_API_KEY: z.string().optional(),
    EMAIL_FROM: z.string().default("Spendly <onboarding@resend.dev>"),
    CRON_SECRET: z.string().min(16).optional(),
    E2E_TODAY: z.iso.date().optional(),
    VERCEL_ENV: z.string().optional(),
  },
  createFinalSchema: (shape) =>
    z
      .object(shape)
      .refine(
        ({ GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET }) =>
          (GOOGLE_CLIENT_ID === undefined) === (GOOGLE_CLIENT_SECRET === undefined),
        { message: "Set both Google keys or neither", path: ["GOOGLE_CLIENT_SECRET"] },
      )
      .refine(({ E2E_TODAY, VERCEL_ENV }) => E2E_TODAY === undefined || VERCEL_ENV === undefined, {
        message: "E2E_TODAY is only for E2E runs, never on Vercel",
        path: ["E2E_TODAY"],
      }),
  experimental__runtimeEnv: {},
  emptyStringAsUndefined: true,
});
