import type {
  IAutoMovieConvexSupportLoft,
  IAutoMovieCreateSupportSectionQuery,
  IAutoMovieGeometryError,
  IAutoMovieResult,
} from "@automovie/interface";
import type { IAutoMovieRecoveryImageProfileSample } from "../contracts";

import { METRES_PER_MILLIMETRE } from "../units/METRES_PER_MILLIMETRE";
import { MILLIMETRES_PER_METRE } from "../units/MILLIMETRES_PER_METRE";

/**
 * Compare a support loft with every measured row. The answer is the largest
 * displacement of a fitted offset or of the section it leaves, in the pixels of
 * its view. The first half of the planes holds one direction of each view and
 * the second half the opposite ones. The comparison ends early once it exceeds
 * the limit.
 */
export function measureRecoverySupportCandidate(
  loft: IAutoMovieConvexSupportLoft,
  samples: readonly IAutoMovieRecoveryImageProfileSample[],
  pitchesMm: readonly number[],
  query: IAutoMovieCreateSupportSectionQuery.Query,
  limitPx: number,
): IAutoMovieResult<number, IAutoMovieGeometryError, null> {
  const views: number = pitchesMm.length;
  const candidateSpans: readonly IAutoMovieConvexSupportLoft["spans"][number][] =
    loft.spans;
  const lastSpan: number = candidateSpans.length - 1;
  let spanCursor: number = 0;
  let span: IAutoMovieConvexSupportLoft["spans"][number] = candidateSpans[0]!;
  let lowerY: number = span.interval.lowerY;
  let upperY: number = span.interval.upperY;
  let residual: number = 0;
  for (const { yMm, values } of samples) {
    const y: number = yMm * METRES_PER_MILLIMETRE;
    if (spanCursor > 0 && y <= lowerY) {
      spanCursor = 0;
      span = candidateSpans[0]!;
      lowerY = span.interval.lowerY;
      upperY = span.interval.upperY;
    }
    while (spanCursor < lastSpan && y > upperY) {
      ++spanCursor;
      span = candidateSpans[spanCursor]!;
      lowerY = span.interval.lowerY;
      upperY = span.interval.upperY;
    }
    const t: number = (y - lowerY) / (upperY - lowerY);
    const u: number = 1 - t;
    const w0: number = u * u * u,
      w1: number = 3 * t * u * u,
      w2: number = 3 * t * t * u,
      w3: number = t * t * t;
    const offsets: number[] = span.offsets.map(
      (q: number[]): number => q[0]! * w0 + q[1]! * w1 + q[2]! * w2 + q[3]! * w3,
    );
    const section: ReturnType<typeof query> = query(offsets);
    if (!section.success) return { ...section, value: null };
    for (let view: number = 0; view < views; view++) {
      const opposite: number = view + views;
      const [nx, nz]: Readonly<[number, number]> = loft.planes[view]!.normal;
      let upper: number = -Infinity,
        negativeLower: number = -Infinity;
      for (const { point } of section.value) {
        // The opposite plane uses the exact negative of this normal.
        // One projection therefore supplies both directional extrema.
        const projection: number = nx * point[0] + nz * point[1];
        upper = Math.max(upper, projection);
        negativeLower = Math.max(negativeLower, -projection);
      }
      residual = Math.max(
        residual,
        Math.abs(MILLIMETRES_PER_METRE * offsets[view]! - values[view]!) / pitchesMm[view]!,
        Math.abs(MILLIMETRES_PER_METRE * upper - values[view]!) / pitchesMm[view]!,
        Math.abs(MILLIMETRES_PER_METRE * offsets[opposite]! - values[opposite]!) / pitchesMm[view]!,
        Math.abs(MILLIMETRES_PER_METRE * negativeLower - values[opposite]!) / pitchesMm[view]!,
      );
    }
    if (residual > limitPx) break;
  }
  return { success: true, value: residual };
}
