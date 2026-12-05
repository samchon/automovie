import { AutoMovieEngineBoneIndex } from "@automovie/engine";
import type { IAutoMovieMotionHumanBody, IAutoMovieMotionHumanEntryState, IAutoMovieMotionHumanActionPlan, IAutoMovieVector3, IAutoMovieMotionHumanPosture, IAutoMoviePose, IAutoMovieResolvedBones, AutoMovieHumanSide, IAutoMovieResolvedBone } from "@automovie/interface";
import { AutoMovieMotionHumanPosture } from "../../../posture/AutoMovieMotionHumanPosture";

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
  const still: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
  return (entry, plan, time): IAutoMovieMotionHumanEntryState => {
    const posture: IAutoMovieMotionHumanPosture = plan.posture(plan.end);
    const pose: IAutoMoviePose = display(posture);
    const feet: IAutoMovieResolvedBones = feetAt.map(pose);
    function foot(
      side: AutoMovieHumanSide,
    ): IAutoMovieMotionHumanEntryState.IFoot {
      const bone: IAutoMovieResolvedBone =
        feet[AutoMovieEngineBoneIndex[`${side}Foot`]]!;
      return {
        ankle: bone.worldPosition,
        rotation: bone.worldRotation,
        planted: true,
        velocity: still,
        acceleration: still,
        spin: still,
      };
    }
    return {
      ...entry,
      time,
      base: { kind: "standing" },
      posture,
      pose,
      feet: { left: foot("left"), right: foot("right") },
      velocity: { joints: [], spins: [], linear: still, angular: still },
      acceleration: still,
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
