import type { AutoMovieViewerTransport } from "../../transport/AutoMovieViewerTransport";
import type { IViewerTransportInitial } from "./IViewerTransportInitial";

/** Admit the source range and initialize its separate review bounds. */
export function initializeViewerTransport(
  options: AutoMovieViewerTransport.IOptions,
): IViewerTransportInitial {
  const available: AutoMovieViewerTransport.IRange = options.available;
  if (
    available.start < 0 ||
    available.start >= available.end ||
    !Number.isSafeInteger(options.frameRate.numerator) ||
    options.frameRate.numerator <= 0 ||
    !Number.isSafeInteger(options.frameRate.denominator) ||
    options.frameRate.denominator <= 0
  )
    throw new Error("Invalid transport range or frame rate");
  return {
    state: { options, rate: 1, wall: 0, origin: 0, generation: 0 },
    available: Object.freeze({ start: available.start, end: available.end }),
    seconds: available.start,
    interval: { start: available.start, end: available.end },
  };
}
