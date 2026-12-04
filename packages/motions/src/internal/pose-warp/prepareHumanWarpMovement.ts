import {
  AutoMovieEngineMotionWarp,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionWarp,
  IAutoMovieVector3,
} from "@automovie/interface";
import type { IHumanWarpMovementReader } from "./IHumanWarpMovementReader";

/**
 * A warp a point takes: the mode, the path's points at the window's opening
 * and landing, the path share when skewed, and the window's seconds.
 */
interface IMoved {
  mode: IAutoMovieMotionWarp.Mode;
  opening: IAutoMovieVector3;
  landing: IAutoMovieVector3;
  skew: ((t: number) => number) | undefined;
  start: number;
  end: number;
}

/**
 * A point of the authored path warped by a mode at a second: moved by the
 * path share (`skew`) or the time share of the translation, or, inside a
 * scale warp's window, its travel from the opening point scaled per axis with
 * the residual moved by the time share; from the landing instant on, moved by
 * the whole translation.
 */
export function prepareHumanWarpMovement(props: IMoved): IHumanWarpMovementReader {
  const { mode, opening, landing, skew, start, end } = props;
  const share: (t: number) => number = AutoMovieEngineMotionWarp.prepareShare(
    start,
    end,
  );
  if (skew !== undefined)
    return (
      now: IAutoMovieVector3,
      translation: IAutoMovieVector3,
      t: number,
    ): IAutoMovieVector3 =>
      AutoMovieEngineMotionWarp.prepareApply({ translation, yaw: 0 })(
        now,
        skew(t),
      );
  if (mode !== "scale")
    return (
      now: IAutoMovieVector3,
      translation: IAutoMovieVector3,
      t: number,
    ): IAutoMovieVector3 =>
      AutoMovieEngineMotionWarp.prepareApply({ translation, yaw: 0 })(
        now,
        share(t),
      );
  return (
    now: IAutoMovieVector3,
    translation: IAutoMovieVector3,
    t: number,
  ): IAutoMovieVector3 => {
    if (t >= end)
      return AutoMovieEngineMotionWarp.prepareApply({ translation, yaw: 0 })(
        now,
        share(t),
      );
    if (t <= start) return now;
    const scale: IAutoMovieMotionWarp.IScale = AutoMovieEngineMotionWarp.scale(
      opening,
      landing,
      AutoMovieEngineVector3.add(landing, translation),
    );
    return AutoMovieEngineVector3.add(
      {
        x: opening.x + scale.factors.x * (now.x - opening.x),
        y: opening.y + scale.factors.y * (now.y - opening.y),
        z: opening.z + scale.factors.z * (now.z - opening.z),
      },
      AutoMovieEngineVector3.scale(scale.rest, share(t)),
    );
  };
}
