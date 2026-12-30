// Drizzle can wrap the driver's error in `cause`
export function violatesConstraint(error: unknown, constraint: string): boolean {
  if (!(error instanceof Error)) return false;
  if ("constraint" in error && error.constraint === constraint) return true;
  return violatesConstraint(error.cause, constraint);
}
