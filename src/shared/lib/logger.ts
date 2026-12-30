// Not server-only: the Better Auth CLI loads it with the DB client
import pino, { type DestinationStream } from "pino";

// Drizzle ends a failed query's message with its values, which can be personal data
const QUERY_VALUES = /\nparams: [\s\S]*$/;

export function withoutQueryValues(message: string) {
  return message.replace(QUERY_VALUES, "");
}

// Not pino's own serializer: it copies every field, a query's values included
function serializeError(error: unknown): unknown {
  if (!(error instanceof Error)) return undefined;
  const message = withoutQueryValues(error.message);

  return {
    type: error.name,
    message,
    code: "code" in error ? error.code : undefined,
    stack: error.stack?.replace(error.message, () => message),
    cause: serializeError(error.cause),
  };
}

export function createLogger(destination?: DestinationStream) {
  const options = {
    serializers: { err: serializeError },
    // Date.now(), pino's default, fails a prerender
    timestamp: () => `,"time":${Math.round(performance.timeOrigin + performance.now())}`,
  };

  return destination ? pino(options, destination) : pino(options);
}

export const logger = createLogger();
