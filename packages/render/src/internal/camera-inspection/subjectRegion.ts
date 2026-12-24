import type { ICameraOcclusionDrawRange } from "./ICameraOcclusionDrawRange";
import type { ICameraOcclusionRegion } from "./ICameraOcclusionRegion";

/**
 * Bounds the native samples the subject's projected box can reach, widened by
 * the same two-sample guard as the blocker overlap test and aligned outward to
 * whole delivered pixels. Undefined when the box misses the raster.
 */
export function subjectRegion(
  subjects: ICameraOcclusionDrawRange,
  sampleWidth: number,
  sampleHeight: number,
  factor: number,
): ICameraOcclusionRegion | undefined {
  function span(
    min: number,
    max: number,
    size: number,
  ): [number, number] | undefined {
    const from: number = Math.max(
      0,
      Math.floor((Math.floor(((min + 1) / 2) * size) - 2) / factor) * factor,
    );
    const to: number = Math.min(
      size,
      Math.ceil((Math.ceil(((max + 1) / 2) * size) + 2) / factor) * factor,
    );
    return to > from ? [from, to] : undefined;
  }
  const x: [number, number] | undefined = span(
    subjects.min.x,
    subjects.max.x,
    sampleWidth,
  );
  const y: [number, number] | undefined = span(
    subjects.min.y,
    subjects.max.y,
    sampleHeight,
  );
  return x === undefined || y === undefined
    ? undefined
    : { x: x[0], y: y[0], width: x[1] - x[0], height: y[1] - y[0] };
}
