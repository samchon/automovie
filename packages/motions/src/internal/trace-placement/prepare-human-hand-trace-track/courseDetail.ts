import type { ITraceMiss } from "./ITraceMiss";

/** Local residual at the nearest forward course point, in the path frame. */
export function courseDetail(
  course: NonNullable<ITraceMiss["course"]>,
): string {
  const { delta, span, slip, depth } = course;
  const micrometres: string = [delta.x, delta.y, delta.z]
    .map((offset: number): string => (offset * 1e6).toFixed(3))
    .join(", ");
  return ` (path-frame residual [${micrometres}]  micrometres; depth ${(depth * 1e6).toFixed(3)}  micrometres; course offset ${(slip * 1000).toFixed(4)} ms in a ${(span * 1000).toFixed(4)} ms span)`;
}
