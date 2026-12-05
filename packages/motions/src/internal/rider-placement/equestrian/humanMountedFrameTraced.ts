import type { IAutoMovieMotionHumanActionPlan } from "@automovie/interface";
import type { IHumanMountedFrameReader } from "./IHumanMountedFrameReader";
import { humanMountedFrameMove } from "./humanMountedFrameMove";
import { HUMAN_MOUNTED_FRAME_LOCAL } from "./HUMAN_MOUNTED_FRAME_LOCAL";

/**
 * Lay a carried plan's arms in the carrier's own frame: the plan's world
 * postures are brought into the carrier contact's frame, where a held hold
 * barely moves, the arms are laid there by `lay` (a planned arm trajectory), and
 * the laid postures are carried back into the world at each second. A trajectory
 * laid in the world would chase a hold the carrier sweeps away between its
 * instants.
 * Parameter plan: The plan, its postures in the world.
 * Parameter carrier: The carrier contact's frame reader.
 * Parameter start: The plan's start, film seconds.
 * Parameter lay: Lays the arms on a plan whose postures are in the carrier's
 * frame.
 * Returns: The plan with its arms laid in the carrier's frame.
 */
export function humanMountedFrameTraced(
  plan: IAutoMovieMotionHumanActionPlan,
  carrier: IHumanMountedFrameReader,
  start: number,
  lay: (
    local: IAutoMovieMotionHumanActionPlan,
  ) => IAutoMovieMotionHumanActionPlan,
): IAutoMovieMotionHumanActionPlan {
  const toLocal = (read: IAutoMovieMotionHumanActionPlan.Read): IAutoMovieMotionHumanActionPlan.Read =>
    (t, projection, evaluation) => humanMountedFrameMove(
      read(t, projection, evaluation),
      carrier(start + t),
      HUMAN_MOUNTED_FRAME_LOCAL,
    );
  const toWorld = (read: IAutoMovieMotionHumanActionPlan.Read): IAutoMovieMotionHumanActionPlan.Read =>
    (t, projection, evaluation) => humanMountedFrameMove(
      read(t, projection, evaluation),
      HUMAN_MOUNTED_FRAME_LOCAL,
      carrier(start + t),
    );
  const local: IAutoMovieMotionHumanActionPlan = {
    ...plan,
    posture: toLocal(plan.posture),
    preparePosture: (channels) =>
      toLocal(plan.preparePosture?.(channels) ?? plan.posture),
  };
  const laid: IAutoMovieMotionHumanActionPlan = lay(local);
  return {
    ...laid,
    posture: toWorld(laid.posture),
    preparePosture: (channels) =>
      toWorld(laid.preparePosture?.(channels) ?? laid.posture),
  };
}
