/** One line of JSON per event, so Vercel logs can be searched. Never log secrets. */
export function log(level: "info" | "warn" | "error", event: string, details: Record<string, unknown> = {}) {
  console[level](JSON.stringify({ level, event, ...details }));
}
