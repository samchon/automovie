import type {
  AutoMovieHumanSide,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieVector3,
} from "@automovie/interface";
import { humanPostureHeading } from "../../../posture/internal/humanPostureHeading";
import { prepareHipJoints } from "../../../posture/internal/prepareHipJoints";
import { prepareHeelMountedFoot } from "./prepareHeelMountedFoot";

/*
 * A posture whose planted feet bearing on their balls are turned toes-down
 * where the shank would lean past the ankle's range (`heelMountedFoot`).
 * Parameter body: The body.
 * Returns: A reader of the posture, in any frame, giving the posture with its
 * planted leg goals turned where needed.
 */
export function prepareHumanMountedPathsHeels(
  body: IAutoMovieMotionHumanBody,
): (posture: IAutoMovieMotionHumanPosture) => IAutoMovieMotionHumanPosture {
  const hips: ReturnType<typeof prepareHipJoints> = prepareHipJoints(body);
  const heeling: Record<
    AutoMovieHumanSide,
    ReturnType<typeof prepareHeelMountedFoot>
  > = {
    left: prepareHeelMountedFoot(body, "left"),
    right: prepareHeelMountedFoot(body, "right"),
  };
  return (
    posture: IAutoMovieMotionHumanPosture,
  ): IAutoMovieMotionHumanPosture => {
    const joints: Record<AutoMovieHumanSide, IAutoMovieVector3> = hips(
      posture.root,
      humanPostureHeading(posture),
      posture.joints.hips,
    );
    const limbs: IAutoMovieMotionHumanPosture["limbs"] = { ...posture.limbs };
    for (const side of ["left", "right"] as const) {
      const goal: IAutoMovieHumanLimbGoal | undefined =
        side === "left" ? limbs.leftLeg : limbs.rightLeg;
      if (goal?.planted === true && goal.on === undefined) {
        const heeled: IAutoMovieHumanLimbGoal = heeling[side](
          goal,
          joints[side],
        );
        if (side === "left") limbs.leftLeg = heeled;
        else limbs.rightLeg = heeled;
      }
    }
    return { ...posture, limbs };
  };
}
