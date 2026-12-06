import { AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";
import type { IMinimizeHumanBrentMinimum } from "../body-fit/IMinimizeHumanBrentMinimum";
import { prepareMinimizeHumanBrent } from "../body-fit/prepareMinimizeHumanBrent";
import type { IHumanTrunkPoseAxis } from "./IHumanTrunkPoseAxis";
import type { IHumanTrunkPoseWrist } from "./IHumanTrunkPoseWrist";
import type { IInterval } from "./IInterval";
import { nearestTurn } from "./nearestTurn";
import type { IArmAbout } from "./IArmAbout";
import { OFFSET_GRID } from "./OFFSET_GRID";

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
  minimize: ReturnType<typeof prepareMinimizeHumanBrent>,
): number {
  const side: IAutoMovieVector3 = AutoMovieEngineVector3.cross(
    hip.axis,
    arm.across,
  );
  const centre: IAutoMovieVector3 = AutoMovieEngineVector3.add(
    hip.point,
    arm.along,
  );
  function carried(theta: number): IAutoMovieVector3 {
    return AutoMovieEngineVector3.add(
      centre,
      AutoMovieEngineVector3.add(
        AutoMovieEngineVector3.scale(arm.across, Math.cos(theta)),
        AutoMovieEngineVector3.scale(side, Math.sin(theta)),
      ),
    );
  }
  const d: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
    goal.point,
    hip.point,
  );
  const lo: number = admitted[0];
  const hi: number = admitted[1];
  const nearest: number = nearestTurn(
    admitted,
    Math.atan2(
      AutoMovieEngineVector3.dot(d, side),
      AutoMovieEngineVector3.dot(d, arm.across),
    ),
  );
  const direction: IAutoMovieVector3 =
    goal.approach ??
    AutoMovieEngineVector3.normalize(
      AutoMovieEngineVector3.subtract(goal.point, carried(nearest)),
    );
  const square: number = reach * reach;
  function largest(theta: number): number {
    const c: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
      goal.point,
      carried(theta),
    );
    const along: number = AutoMovieEngineVector3.dot(c, direction);
    const disc: number =
      along * along - AutoMovieEngineVector3.dot(c, c) + square;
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
    const c: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
      goal.point,
      carried(nearest),
    );
    return -AutoMovieEngineVector3.dot(c, direction);
  }
  if (step === 0) return most;
  const found: IMinimizeHumanBrentMinimum = minimize(
    (theta: number): number => {
      const value: number = largest(theta);
      return value === -Infinity ? -most : -value;
    },
    lo + Math.max(0, best - 1) * step,
    lo + Math.min(OFFSET_GRID, best + 1) * step,
  );
  return Math.max(most, -found.value);
}
