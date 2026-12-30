export const PERIOD_EARLIER = "period-earlier";
export const PERIOD_LATER = "period-later";

export type PeriodDirection = typeof PERIOD_EARLIER | typeof PERIOD_LATER;

// Otherwise nested `enter`/`exit` animate instead of moving with the content
export const NO_PERIOD_ANIMATION = { [PERIOD_EARLIER]: "none", [PERIOD_LATER]: "none" } as const;
