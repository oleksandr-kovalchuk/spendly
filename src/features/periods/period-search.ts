import { createLoader, parseAsString } from "nuqs/server";

// Raw: `parsePeriod` validates the pair together
export const periodSearchParsers = { period: parseAsString, date: parseAsString };

export const loadPeriodSearch = createLoader(periodSearchParsers);
