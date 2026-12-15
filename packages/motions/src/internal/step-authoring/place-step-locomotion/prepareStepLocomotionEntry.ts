import { AutoMovieCoreBoneIndex } from "@automovie/core";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanEntryState,
  IAutoMovieMotionHumanPosture,
  IAutoMoviePose,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
} from "@automovie/interface";

import { AutoMovieMotionHumanPosture } from "../../../primitives/human/posture/AutoMovieMotionHumanPosture";
import { ZERO } from "../../reference-frames/ZERO";

/** Carry the displayed standing pose and support points through a gait join. */
export function prepareStepLocomotionEntry(
  body: IAutoMovieMotionHumanBody,
): (
  entry: IAutoMovieMotionHumanEntryState,
  plan: IAutoMovieMotionHumanActionPlan,
  time: number,
) => IAutoMovieMotionHumanEntryState {
  const display: ReturnType<typeof AutoMovieMotionHumanPosture.prepareDisplay> =
    AutoMovieMotionHumanPosture.prepareDisplay(body);
  const feetAt: ReturnType<typeof body.poseResolution.prepareBones> =
    body.poseResolution.prepareBones(["leftFoot", "rightFoot"]);
  return (entry, plan, time): IAutoMovieMotionHumanEntryState => {
    const posture: IAutoMovieMotionHumanPosture = plan.posture(plan.end);
    const pose: IAutoMoviePose = display(posture);
    const feet: IAutoMovieResolvedBones = feetAt.map(pose);
    function foot(
      side: AutoMovieHumanSide,
    ): IAutoMovieMotionHumanEntryState.IFoot {
      const bone: IAutoMovieResolvedBone =
        feet[AutoMovieCoreBoneIndex[`${side}Foot`]]!;
      return {
        ankle: bone.worldPosition,
        rotation: bone.worldRotation,
        planted: true,
        velocity: ZERO,
        acceleration: ZERO,
        spin: ZERO,
      };
    }
    return {
      ...entry,
      time,
      base: { kind: "standing" },
      posture,
      pose,
      feet: { left: foot("left"), right: foot("right") },
      velocity: { joints: [], spins: [], linear: ZERO, angular: ZERO },
      acceleration: ZERO,
      supports: plan.contacts.flatMap(
        ({
          start: _start,
          end,
          ...support
        }): IAutoMovieMotionHumanEntryState.ISupport[] =>
          end === 1 ? [support] : [],
      ),
    };
  };
}
