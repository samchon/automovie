import type { AutoMovieViewerTransport } from "../../transport/AutoMovieViewerTransport";
import { admitViewerClock } from "./admitViewerClock";
import { createViewerClock } from "./createViewerClock";

/**
 * Read the review bounds and speed of an address. The film clock decides which
 * of them can play.
 *
 * @param params Search parameters `start`, `end` and `speed`.
 * @param available The source's range.
 * @returns The bounds, the available ones when omitted, and the speed, real
 *   time when omitted.
 * @throws {Error} For text that is no decimal number, bounds outside the
 *   range, or what the film clock refuses.
 */
export function readReviewInterval(
  params: URLSearchParams,
  available: Readonly<AutoMovieViewerTransport.IRange>,
): AutoMovieViewerTransport.IInterval {
  function read(name: string, fallback: number): number {
    const text: string | null = params.get(name);
    if (text === null) return fallback;
    const value: number = Number(text);
    // Detect a decimal text beyond the largest number.
    if (!DECIMAL.test(text) || Math.abs(value) === Infinity)
      throw new Error(`URL ${name} must contain a decimal number`);
    return value;
  }
  const start: number = read("start", available.start);
  const end: number = read("end", available.end);
  const speed: number = read("speed", 1);
  if (start < available.start || end > available.end)
    throw new Error(
      `URL bounds ${start} to ${end} must remain inside [${available.start},${available.end}]`,
    );
  try {
    admitViewerClock(
      createViewerClock([available.start, available.end], null),
      { interval: [start, end], rate: speed },
    );
  } catch (cause: unknown) {
    throw new Error(
      `URL start ${start}, end ${end} and speed ${speed} cannot play: ${cause instanceof Error ? cause.message : String(cause)}`,
      { cause },
    );
  }
  return { start, end, speed };
}

/**
 * A decimal number, optionally signed, with an optional exponent.
 */
const DECIMAL: RegExp = /^\s*[+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?\s*$/iu;
