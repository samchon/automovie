import type { IAutoMovieMotionHumanBodyFitTypes, IAutoMovieResolvedBone } from "@automovie/interface";
import type { IHumanFitTargetsReading } from "./IHumanFitTargetsReading";
import type { IHumanFitTargetsFrame } from "./IHumanFitTargetsFrame";
import { humanFitTargetsExpressed } from "./humanFitTargetsExpressed";
import { AutoMovieEngineBoneIndex } from "@automovie/engine";

/*
 * Read each new goal frame on its actual anchor, sharing that same inverse with
 * the current model's relative twists.
 */
export function humanFitTargetsFrame(
  target: IAutoMovieMotionHumanBodyFitTypes.ITarget,
  r: IHumanFitTargetsReading,
  k: number,
): IHumanFitTargetsFrame {
  if (target.on === undefined)
    return target.frame === undefined
      ? { point: r.points[k]!, turn: r.turns[k]! }
      : humanFitTargetsExpressed(r, k, target.frame.position, target.frame.rotation);
  const anchor: IAutoMovieResolvedBone | undefined = r.bones[AutoMovieEngineBoneIndex[target.on]];
  if (anchor === undefined)
    throw new Error(`Target anchor ${target.on} is absent`);
  return humanFitTargetsExpressed(r, k, anchor.worldPosition, anchor.worldRotation, target.on);
}
