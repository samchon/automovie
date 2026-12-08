import { AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanWeapon,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * Where a strike's goal lies in its target's frame: the aim and scatter on the
 * tangent plane, and per outcome one effector width across the line for a
 * graze, the clearance and the outward draw along the normal for a miss, or
 * the share of the travel back along the line for a feint.
 */
export function landing(
  outcome: IAutoMovieMotionHumanWeapon.IOutcome,
  through: IAutoMovieVector3,
  travel: number,
  width: number,
  tangent: IAutoMovieVector3,
  normal: number,
): IAutoMovieVector3 {
  if (outcome.type === "miss")
    return { ...tangent, y: outcome.clearance + Math.abs(normal) };
  if (outcome.type === "feint")
    return AutoMovieEngineVector3.add(
      tangent,
      AutoMovieEngineVector3.scale(
        AutoMovieEngineVector3.normalize(through),
        -(1 - outcome.share) * travel,
      ),
    );
  if (outcome.type !== "graze") return tangent;

  // Across the line: square to the strike's run along the tangent plane, or
  // along the frame's +X for a strike straight on.
  const run: number = Math.hypot(through.x, through.z);
  const across: IAutoMovieVector3 =
    run <= 1e-9
      ? { x: 1, y: 0, z: 0 }
      : { x: -through.z / run, y: 0, z: through.x / run };
  return AutoMovieEngineVector3.add(
    tangent,
    AutoMovieEngineVector3.scale(across, width),
  );
}
