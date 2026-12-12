import type { LogLevel } from '../config';

export type LogFields = Record<string, string | number | boolean | null | undefined>;

export interface Logger {
  debug(event: string, fields?: LogFields): void;
  info(event: string, fields?: LogFields): void;
  warn(event: string, fields?: LogFields): void;
  error(event: string, fields?: LogFields): void;
}

const PRIORITY: Record<LogLevel, number> = {
  debug: 10,
  info: 20,
  warn: 30,
  error: 40,
};

export function createLogger(
  level: LogLevel,
  sink: (line: string) => void = (line) => process.stderr.write(`${line}\n`),
): Logger {
  const threshold = PRIORITY[level];

  const write = (entryLevel: LogLevel, event: string, fields: LogFields = {}): void => {
    if (PRIORITY[entryLevel] < threshold) {
      return;
    }
    sink(
      JSON.stringify({
        ts: new Date().toISOString(),
        level: entryLevel,
        event,
        ...fields,
      }),
    );
  };

  return {
    debug: (event, fields) => write('debug', event, fields),
    info: (event, fields) => write('info', event, fields),
    warn: (event, fields) => write('warn', event, fields),
    error: (event, fields) => write('error', event, fields),
  };
}
