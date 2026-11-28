/**
 * Minimal levelled logger. Kept dependency-free on purpose: it gives every
 * call site one consistent, timestamped format and a single place to swap in
 * pino/winston later without touching application code.
 */
const LEVELS = { error: 0, warn: 1, info: 2, debug: 3 };

const activeLevel =
  process.env.LOG_LEVEL && process.env.LOG_LEVEL in LEVELS
    ? LEVELS[process.env.LOG_LEVEL]
    : process.env.NODE_ENV === "production"
      ? LEVELS.info
      : LEVELS.debug;

function emit(level, sink, args) {
  if (LEVELS[level] > activeLevel) return;
  sink(`${new Date().toISOString()} ${level.toUpperCase().padEnd(5)}`, ...args);
}

const logger = {
  error: (...args) => emit("error", console.error, args),
  warn: (...args) => emit("warn", console.warn, args),
  info: (...args) => emit("info", console.log, args),
  debug: (...args) => emit("debug", console.log, args),
};

export default logger;
