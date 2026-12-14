import { AutoMovieCoreMath, AutoMovieCoreVector3 } from "@automovie/core";
import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IArmAbout } from "./IArmAbout";
import type { IHumanTrunkPoseAxis } from "./IHumanTrunkPoseAxis";
import type { IHumanTrunkPoseWrist } from "./IHumanTrunkPoseWrist";
import type { IInterval } from "./IInterval";
import { OFFSET_GRID } from "./OFFSET_GRID";
import { nearestTurn } from "./nearestTurn";

/**
 * The largest offset, metres, by which a refused goal moved along its
 * approach is reached by some hinge in `admitted` (radians): the carried point
 * at hinge θ is `H + along + across cos θ + (axis × across) sin θ`, and the
 * goal `t + s·a` lies within `reach` of it for `s` up to `−c·a + √((c·a)² −
 * |c|² + reach²)` with `c = t − P(θ)`, a closed form per hinge. The hinges are
 * read on a grid of `OFFSET_GRID` intervals and the best refined by Brent's
 * method (Brent 1973). The approach is the goal's, or the line from the
 * carried point at the nearest hinge toward the goal. Where no hinge's line
 * meets the reach at all, the offset of the line's closest approach to the
 * carried point is returned, which still falls short.
 */
export function feasibleOffset(
  hip: IHumanTrunkPoseAxis,
  arm: IArmAbout,
  goal: IHumanTrunkPoseWrist,
  reach: number,
  admitted: IInterval,
  tolerance: number,
): number {
  const side: IAutoMovieVector3 = AutoMovieCoreVector3.cross(
    hip.axis,
    arm.across,
  );
  const centre: IAutoMovieVector3 = AutoMovieCoreVector3.add(
    hip.point,
    arm.along,
  );
  function carried(theta: number): IAutoMovieVector3 {
    return AutoMovieCoreVector3.add(
      centre,
      AutoMovieCoreVector3.add(
        AutoMovieCoreVector3.scale(arm.across, Math.cos(theta)),
        AutoMovieCoreVector3.scale(side, Math.sin(theta)),
      ),
    );
  }
  const d: IAutoMovieVector3 = AutoMovieCoreVector3.subtract(
    goal.point,
    hip.point,
  );
  const lo: number = admitted[0];
  const hi: number = admitted[1];
  const nearest: number = nearestTurn(
    admitted,
    Math.atan2(
      AutoMovieCoreVector3.dot(d, side),
      AutoMovieCoreVector3.dot(d, arm.across),
    ),
  );
  const direction: IAutoMovieVector3 =
    goal.approach ??
    AutoMovieCoreVector3.normalize(
      AutoMovieCoreVector3.subtract(goal.point, carried(nearest)),
    );
  const square: number = reach * reach;
  function largest(theta: number): number {
    const c: IAutoMovieVector3 = AutoMovieCoreVector3.subtract(
      goal.point,
      carried(theta),
    );
    const along: number = AutoMovieCoreVector3.dot(c, direction);
    const disc: number =
      along * along - AutoMovieCoreVector3.dot(c, c) + square;
    return disc < 0 ? -Infinity : -along + Math.sqrt(disc);
  }
  const step: number = (hi - lo) / OFFSET_GRID;
  let best: number = 0;
  let most: number = -Infinity;
  for (let i: number = 0; i <= OFFSET_GRID; ++i) {
    const value: number = largest(lo + i * step);
    if (value > most) {
      most = value;
      best = i;
    }
  }
  if (most === -Infinity) {
    const c: IAutoMovieVector3 = AutoMovieCoreVector3.subtract(
      goal.point,
      carried(nearest),
    );
    return -AutoMovieCoreVector3.dot(c, direction);
  }
  if (step === 0) return most;
  const found: AutoMovieCoreMath.IBracketedMinimumResult = AutoMovieCoreMath.bracketedMinimum(
    (theta: number): number => {
      const value: number = largest(theta);
      return value === -Infinity ? -most : -value;
    },
    lo + Math.max(0, best - 1) * step,
    lo + Math.min(OFFSET_GRID, best + 1) * step,
    tolerance,
  );
  return Math.max(most, -found.value);
}
