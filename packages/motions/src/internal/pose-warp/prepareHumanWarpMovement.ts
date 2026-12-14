import {
  AutoMovieCoreMotionWarp,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  IAutoMovieMotionWarp,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IHumanWarpMovementReader } from "./IHumanWarpMovementReader";
import type { IPrepareHumanWarpMovementMoved as IMoved } from "./IPrepareHumanWarpMovementMoved";

/**
 * A point of the authored path warped by a mode at a second: moved by the
 * path share (`skew`) or the time share of the translation, or, inside a
 * scale warp's window, its travel from the opening point scaled per axis with
 * the residual moved by the time share; from the landing instant on, moved by
 * the whole translation.
 */
export function prepareHumanWarpMovement(props: IMoved): IHumanWarpMovementReader {
  const { mode, opening, landing, skew, start, end } = props;
  const share: (t: number) => number = AutoMovieCoreMotionWarp.prepareShare(
    start,
    end,
  );
  if (skew !== undefined)
    return (
      now: IAutoMovieVector3,
      translation: IAutoMovieVector3,
      t: number,
    ): IAutoMovieVector3 =>
      AutoMovieCoreMotionWarp.prepareApply({ translation, yaw: 0 })(
        now,
        skew(t),
      );
  if (mode !== "scale")
    return (
      now: IAutoMovieVector3,
      translation: IAutoMovieVector3,
      t: number,
    ): IAutoMovieVector3 =>
      AutoMovieCoreMotionWarp.prepareApply({ translation, yaw: 0 })(
        now,
        share(t),
      );
  return (
    now: IAutoMovieVector3,
    translation: IAutoMovieVector3,
    t: number,
  ): IAutoMovieVector3 => {
    if (t >= end)
      return AutoMovieCoreMotionWarp.prepareApply({ translation, yaw: 0 })(
        now,
        share(t),
      );
    if (t <= start) return now;
    const scale: IAutoMovieMotionWarp.IScale = AutoMovieCoreMotionWarp.scale(
      opening,
      landing,
      AutoMovieCoreVector3.add(landing, translation),
    );
    return AutoMovieCoreVector3.add(
      {
        x: opening.x + scale.factors.x * (now.x - opening.x),
        y: opening.y + scale.factors.y * (now.y - opening.y),
        z: opening.z + scale.factors.z * (now.z - opening.z),
      },
      AutoMovieCoreVector3.scale(scale.rest, share(t)),
    );
  };
}
