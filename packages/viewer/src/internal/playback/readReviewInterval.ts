import type { AutoMovieViewerTransport } from "../../transport/AutoMovieViewerTransport";

/**
 * A decimal number, optionally signed, with an optional exponent.
 */
const DECIMAL: RegExp = /^\s*[+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?\s*$/iu;

/** Read the exact supported bounds and speed from a review address. */
export function readReviewInterval(
  params: URLSearchParams,
  available: Readonly<AutoMovieViewerTransport.IRange>,
  speeds: readonly number[] = [0.25, 0.5, 1],
): AutoMovieViewerTransport.IInterval {
  function read(name: string, fallback: number): number {
    const text: string | null = params.get(name);
    if (text === null) return fallback;
    if (!DECIMAL.test(text))
      throw new Error(`URL ${name} must contain a decimal number`);
    return Number(text);
  }
  const start: number = read("start", available.start);
  const end: number = read("end", available.end);
  const speed: number = read("speed", 1);
  if (
    !speeds.includes(speed) ||
    start < available.start ||
    end > available.end ||
    start >= end
  )
    throw new Error(
      `URL requires ${available.start} <= start < end <= ${available.end} and a speed of ${speeds.join(", ")}`,
    );
  return { start, end, speed };
}
