import type { AutoMovieRecoveryGuideFitting } from "../../guides";
import type { IDirection } from "./IDirection";
import type { IGuideArc } from "./IGuideArc";
import type { IGuideRow } from "./IGuideRow";
import type { IGuideSite } from "./IGuideSite";
import type { IRadialPoint } from "./IRadialPoint";
import { angleAfter } from "./angleAfter";
import { angleSpan } from "./angleSpan";
import { chordRadius } from "./chordRadius";
import { guideRadius } from "./guideRadius";
import { scaledRadius } from "./scaledRadius";

/**
 * Merge the polygon breaks in a sector, checking both sets of corners.
 *
 * Between consecutive rays each boundary is a segment. Matching equal
 * fractions of those segments gives a convex combination of endpoint
 * displacements. Their maximum covers interiors in both directions in real
 * arithmetic. The reported binary64 discrepancy is a numerical estimate.
 */
export function measureGuideArc(
  rows: readonly IGuideRow[],
  template: readonly IRadialPoint[],
  start: IGuideSite,
  end: IGuideSite,
  work: Pick<AutoMovieRecoveryGuideFitting.IFit, "boundaryChecks">,
): IGuideArc {
  const result: IGuideArc = { start, end, miss: 0, witness: start };
  const first: number = angleAfter(template, start.angle);
  const span: number = angleSpan(start.angle, end.angle);

  function check(d: IDirection, a: number, b: number): void {
    ++work.boundaryChecks;
    const miss: number = a > 0 && b > 0 ? Math.abs(a - b) : Infinity;
    if (miss > result.miss) {
      result.miss = miss;
      result.witness = d;
    }
  }

  for (const { points, stationMm } of rows) {
    const left: number = start.profile ? guideRadius(start.profile, stationMm) : start.radiusMm;
    const right: number = start === end ? left :
      end.profile ? guideRadius(end.profile, stationMm) : end.radiusMm;
    const l: number = left / start.radiusMm;
    const r: number = right / end.radiusMm;
    let i: number = angleAfter(points, start.angle);
    let before: IRadialPoint = points[i === 0 ? points.length - 1 : i - 1]!;
    let after: IRadialPoint = points[i]!;
    let a: IRadialPoint = start;
    let ra: number = left;
    for (let k: number = 0; ; ++k) {
      const next: IRadialPoint = template[(k + first) % template.length]!;
      const last: boolean = k === template.length || angleSpan(start.angle, next.angle) >= span;
      const b: IRadialPoint = last ? end : next;
      const rb: number = last ? right :
        scaledRadius(b.angle, b.radiusMm, start.angle, end.angle, l, r);
      const length: number = angleSpan(a.angle, b.angle);
      while (angleSpan(a.angle, after.angle) < length) {
        check(after, after.radiusMm, chordRadius(a, ra, b, rb, after));
        before = after;
        i = (i + 1) % points.length;
        after = points[i]!;
      }
      check(b, rb, chordRadius(before, before.radiusMm, after, after.radiusMm, b));
      if (last) break;
      if (after.angle === b.angle) {
        before = after;
        i = (i + 1) % points.length;
        after = points[i]!;
      }
      a = b;
      ra = rb;
    }
  }
  return result;
}
