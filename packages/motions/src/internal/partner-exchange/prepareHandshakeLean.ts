import type {
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanBody,
} from "@automovie/interface";
import { AutoMovieEngineMotionSampling } from "@automovie/engine";
import type { IHandshakeMeetingRead } from "./IHandshakeMeetingRead";
import { prepareHumanSeatedReachPose } from "../seated-reach/prepareHumanSeatedReachPose";

/**
 * A handshake's base with the trunk leaned over the seat: in over the reach,
 * held through the pump, out over the return.
 * Parameter body: The body.
 * Parameter base: The standing base.
 * Parameter lean: The share of the seated joints' rooms at the clasp, and those
 * joints.
 * Parameter phases: The reach's, the shake's and the return's seconds.
 * Returns: The base, unchanged when the lean is none.
 */
export function prepareHandshakeLean(
  body: IAutoMovieMotionHumanBody,
  base: IAutoMovieMotionHumanActionPlan,
  lean: IHandshakeMeetingRead["lean"],
  phases: ILeanedPhases,
): IAutoMovieMotionHumanActionPlan {
  if (lean.share === 0) return base;
  const { reach, shake, back } = phases;
  const { share }: AutoMovieEngineMotionSampling.IMinimumJerk =
    AutoMovieEngineMotionSampling.prepareMinimumJerk();
  const posed = prepareHumanSeatedReachPose(body, lean.joints);
  function prepareLean(read: IAutoMovieMotionHumanActionPlan.Read): IAutoMovieMotionHumanActionPlan.Read {
    return (time, projection, evaluation) => {
      const t: number = Math.min(reach + shake + back, Math.max(0, time));
      const ratio: number =
        t < reach
          ? share(t / reach)
          : t <= reach + shake
            ? 1
            : Math.max(0, 1 - share((t - reach - shake) / back));
      return posed(read(time, projection, evaluation), lean.share * ratio);
    };
  }
  const { preparePosture: _preparePosture, ...entered } = base;
  return {
    ...entered,
    posture: prepareLean(base.posture),
  };
}

/**
 * The record of `ILeanedPhases`'s site.
 */
type ILeanedPhases = { reach: number; shake: number; back: number };
