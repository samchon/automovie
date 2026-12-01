import { AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieMotionHumanBodyFitTypes, IAutoMovieVector3 } from "@automovie/interface";
import type { IHumanFitTargetsReading } from "./IHumanFitTargetsReading";
import { humanFitTargetsTilt } from "./humanFitTargetsTilt";
import { humanFitTargetsAcross } from "./humanFitTargetsAcross";
import { humanFitTargetsTurn } from "./humanFitTargetsTurn";
import type { IHumanFitTargetsFrame } from "./IHumanFitTargetsFrame";
import { humanFitTargetsFrame } from "./humanFitTargetsFrame";
import { humanFitTargetsError } from "./humanFitTargetsError";

/*
 * Signed exact-point errors or excess outside the point bound, then turns.
 * Parameter target: The goal and physical radius, if any.
 * Parameter r: The current body reading.
 * Parameter k: Its target index.
 * Returns: Metres and radians in row order.
 */
export function humanFitTargetsMisses(
  target: IAutoMovieMotionHumanBodyFitTypes.ITarget,
  r: IHumanFitTargetsReading,
  k: number,
): number[] {
  const at: IHumanFitTargetsFrame = humanFitTargetsFrame(target, r, k);
  const delta: IAutoMovieVector3 = humanFitTargetsError(target, at.point);
  const out: number[] =
    target.bound === undefined
      ? (target.axes ?? (["x", "y", "z"] as const)).map(
          (axis: MissesOutAxis): number => delta[axis],
        )
      : [Math.max(0, AutoMovieEngineVector3.length(delta) - target.bound)];
  if (target.rotation !== undefined) {
    const e: IAutoMovieVector3 = humanFitTargetsTurn(target.rotation, at.turn);
    out.push(e.x, e.y, e.z);
  }
  if (target.normal !== undefined) {
    const e: IAutoMovieVector3 = humanFitTargetsTilt(target, at.turn);
    for (const axis of humanFitTargetsAcross(target.normal.world))
      out.push(AutoMovieEngineVector3.dot(e, axis));
  }
  return out;
}

type MissesOutAxis = "x" | "y" | "z";
