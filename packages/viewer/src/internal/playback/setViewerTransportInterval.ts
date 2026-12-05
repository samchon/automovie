import type { AutoMovieViewerTransport } from "../../transport/AutoMovieViewerTransport";

/** Commit new bounds after placing their start. */
export function setViewerTransportInterval(
  transport: AutoMovieViewerTransport,
  start: number, end: number,
): void {
  if (
    start < transport.available.start ||
    end > transport.available.end ||
    end <= start
  )
    throw new Error(
      `Review interval must remain inside [${transport.available.start},${transport.available.end}]`,
    );
  transport.seek(start);
  transport.interval = { start, end };
}
