import { AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieVector3,
} from "@automovie/interface";

import { HumanMountPushSquare } from "./HumanMountPushSquare";

/**
 * The pole-vector knee of the two-link leg from a hip to an ankle, the knee
 * `bend` reads the ankle by and the limb fit places.
 * Parameter body: The body, whose thigh and shank lengths are read.
 * Returns: The knee in world metres, for the hip joint, the ankle and the
 * knee's pole in world metres; null for a degenerate leg.
 */
export function prepareHumanMountPushKnee(
  body: IAutoMovieMotionHumanBody,
): (
  hip: IAutoMovieVector3,
  ankle: IAutoMovieVector3,
  pole: IAutoMovieVector3,
) => IAutoMovieVector3 | null {
  const thigh: number = body.measure.thigh;
  const shank: number = body.measure.shank;
  return (
    hip: IAutoMovieVector3,
    ankle: IAutoMovieVector3,
    pole: IAutoMovieVector3,
  ): IAutoMovieVector3 | null => {
    const reach: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
      ankle,
      hip,
    );
    const distance: number = AutoMovieEngineVector3.length(reach);
    if (distance < 1e-9) return null;
    const down: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
      reach,
      1 / distance,
    );
    const out: IAutoMovieVector3 | null = HumanMountPushSquare(
      AutoMovieEngineVector3.subtract(pole, hip),
      down,
    );
    if (out === null) return null;
    const span: number = Math.min(
      thigh + shank,
      Math.max(Math.abs(thigh - shank), distance),
    );
    const along: number =
    (thigh * thigh + span * span - shank * shank) / (2 * span);
    return AutoMovieEngineVector3.add(
      hip,
      AutoMovieEngineVector3.add(
        AutoMovieEngineVector3.scale(down, along),
        AutoMovieEngineVector3.scale(
          out,
          Math.sqrt(Math.max(0, thigh * thigh - along * along)),
        ),
      ),
    );
  };
}
