import { AutoMovieEngineMath } from "@automovie/engine";
import type {
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IHumanAuditStaticBearing } from "./IHumanAuditStaticBearing";

/** Read the bearing region in its support frame. */
export function prepareRegion(): (
  bones: IAutoMovieResolvedBones,
  open: readonly IHumanAuditStaticBearing[],
  t: number,
) => IAutoMovieVector3[] {
  const hullOf: (points: readonly IAutoMovieVector3[]) => IAutoMovieVector3[] =
    AutoMovieEngineMath.prepareConvexHull2D();
  return (
    bones: IAutoMovieResolvedBones,
    open: readonly IHumanAuditStaticBearing[],
    t: number,
  ): IAutoMovieVector3[] => {
    const total: number = open.reduce(
      (sum: number, o: IHumanAuditStaticBearing): number => sum + o.window.contact.load!,
      0,
    );
    let sum: IAutoMovieVector3[] = [{ x: 0, y: 0, z: 0 }];
    for (const { window: w, patch, support } of open) {
      const share: number = w.contact.load! / total;
      if (share === 0) continue;
      const corners: IAutoMovieVector3[] = patch(bones, support?.(t));
      const next: IAutoMovieVector3[] = [];
      for (const s of sum)
        for (const c of corners)
          next.push({
            x: s.x + share * c.x,
            y: s.y + share * c.y,
            z: s.z + share * c.z,
          });
      sum = next.length >= 3 ? hullOf(next) : next;
    }
    return sum;
  };
}
