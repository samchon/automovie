import type { IHumanTracePathSpan } from "./IHumanTracePathSpan";

/** Retain the action endpoints and each distinct surface transition in order. */
export function readHumanTraceSurfaceStops(
  spans: readonly IHumanTracePathSpan[],
  start: number,
  end: number,
): number[] {
  return [
    ...new Set([
      start,
      ...spans.flatMap((span: IHumanTracePathSpan): number[] => [
        span.start,
        span.end,
      ]),
      end,
    ]),
  ];
}
