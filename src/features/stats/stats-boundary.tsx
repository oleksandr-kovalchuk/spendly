"use client";

import { catchError, type ErrorInfo } from "next/error";
import type { ReactNode } from "react";

import { StatsError } from "./stats-error";

function Fallback(_props: unknown, { retry }: ErrorInfo) {
  return <StatsError onRetry={retry} />;
}

const Boundary = catchError(Fallback);

export function StatsBoundary({ children }: { children: ReactNode }) {
  return <Boundary>{children}</Boundary>;
}
