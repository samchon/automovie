import type { AutoMovieRecoveryGuideFitting } from "../../guides";
import type { IGuideRow } from "./IGuideRow";
import type { IRadialPoint } from "./IRadialPoint";
import { radiusAt } from "./radiusAt";

/**
 * Keep endpoints and split at the greatest radius miss at a measured height.
 *
 * @reference [Ramer, 1972](https://quaoar.su/files/papers/misc/ramer1972.pdf)
 * uses a stack of unresolved intervals. Here the independent variable is fixed
 * by the section plane, so the error is in radius at that station.
 */
export function heightProfile(
  rows: readonly IGuideRow[],
  ray: IRadialPoint,
  toleranceMm: number,
  work: Pick<AutoMovieRecoveryGuideFitting.IFit, "profileChecks">,
): [number, number][] {
  const radii: number[] = rows.map((row: IGuideRow): number => radiusAt(row.points, ray));
  const profile: [number, number][] = [[rows[0]!.stationMm, radii[0]!]];
  const ends: number[] = [rows.length - 1];
  let a: number = 0;
  while (ends.length) {
    const b: number = ends[ends.length - 1]!;
    const start: number = rows[a]!.stationMm;
    const span: number = rows[b]!.stationMm - start;
    let worst: number = toleranceMm;
    let split: number = -1;
    for (let j: number = a + 1; j < b; ++j) {
      const t: number = (rows[j]!.stationMm - start) / span;
      const miss: number = Math.abs(radii[j]! - ((1 - t) * radii[a]! + t * radii[b]!));
      ++work.profileChecks;
      if (miss > worst) {
        worst = miss;
        split = j;
      }
    }
    if (split >= 0) ends.push(split);
    else {
      profile.push([rows[b]!.stationMm, radii[b]!]);
      ends.pop();
      a = b;
    }
  }
  return profile;
}
