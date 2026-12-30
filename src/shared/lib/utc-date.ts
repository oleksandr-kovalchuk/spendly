// A day has no zone: formatted in UTC, it's the same everywhere
export const DAY_TIME_ZONE = "UTC";

export function utcDateOf(day: string) {
  return new Date(`${day}T00:00:00Z`);
}
