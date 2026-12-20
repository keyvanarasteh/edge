/** One JSON object per line, so Workers Logs can filter on any field. Never pass a token or a secret in `data`. */

type Level = 'debug' | 'info' | 'warn' | 'error';

export function log(level: Level, msg: string, data: Record<string, unknown> = {}): void {
  const line = JSON.stringify({ level, msg, ...data });
  if (level === 'error') console.error(line);
  else if (level === 'warn') console.warn(line);
  else console.log(line);
}

export const errorText = (e: unknown) => (e instanceof Error ? e.message : String(e));
