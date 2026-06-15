/**
 * Server-side logger. Wraps console so output is uniform and can later
 * be swapped for a structured logger (pino / winston) without touching
 * call sites. Import only from server code (lib / API routes), never
 * from client components.
 */
const tag = (level: string) => `[${level}]`

export const logger = {
  info: (...args: unknown[]) => console.log(tag('info'), ...args),
  warn: (...args: unknown[]) => console.warn(tag('warn'), ...args),
  error: (...args: unknown[]) => console.error(tag('error'), ...args),
  debug: (...args: unknown[]) => {
    if (process.env.NODE_ENV !== 'production') console.debug(tag('debug'), ...args)
  },
}
