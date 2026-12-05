import type { IHumanTracePathSpan } from "./IHumanTracePathSpan";
import type { IHumanTraceTimed } from "./IHumanTraceTimed";

/** Project trace contact spans onto the authored action window. */
export function prepareHumanTraceSurfaceSpans(
  traced: IHumanTraceTimed,
): (start: number, end: number) => readonly IHumanTracePathSpan[] {
  if (!("timed" in traced)) {
    const { surfaces } = traced.beats;
    return (): readonly IHumanTracePathSpan[] => surfaces;
  }
  const { timed } = traced;
  const total: number = timed.end;
  return (start: number, end: number): IHumanTracePathSpan[] =>
    timed.surfaces.map(
      (span: IHumanTracePathSpan): IHumanTracePathSpan => ({
        start:
          span.start === 0
            ? start
            : start + (end - start) * (span.start / total),
        end:
          span.end === total
            ? end
            : start + (end - start) * (span.end / total),
      }),
    );
}
