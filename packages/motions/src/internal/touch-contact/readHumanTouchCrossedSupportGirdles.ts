import { AutoMovieEngineKinematics } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanBody,
  AutoMovieHumanSide,
  IAutoMovieMotionHumanTouchStance,
  AutoMovieHumanoidBone,
  IAutoMovieJointConstraint,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";
import { readHumanBone } from "../body-kinematics/readHumanBone";

/**
 * The shoulder boundary configurations for opposite over- and under-arm
 * passages, approached with the existing reach envelope.
 */
export function readHumanTouchCrossedSupportGirdles(
  body: IAutoMovieMotionHumanBody,
  primary: AutoMovieHumanSide,
): NonNullable<IAutoMovieMotionHumanTouchStance.IProps["girdles"]> {
  function bounds(side: AutoMovieHumanSide): HumanTouchCrossedSupportAngles {
    const bone: AutoMovieHumanoidBone = `${side}Shoulder`;
    const range: IAutoMovieJointConstraint | null =
      AutoMovieEngineKinematics.getConstraint(
        bone,
        readHumanBone(body, bone)?.constraint ?? null,
      );
    const end: GirdlesBoundsEnd = side === primary ? "min" : "max";
    return [range?.flexion?.[end] ?? 0, range?.abduction?.[end] ?? 0, 0];
  }
  const left: HumanTouchCrossedSupportAngles = bounds("left");
  const right: HumanTouchCrossedSupportAngles = bounds("right");
  return (
    posture: IAutoMovieMotionHumanPosture,
    ratio: number,
  ): IAutoMovieMotionHumanPosture => {
    function at(bone: GirdlesAtBone, end: HumanTouchCrossedSupportAngles): HumanTouchCrossedSupportAngles {
      const was: HumanTouchCrossedSupportAngles = posture.joints[bone] ?? [0, 0, 0];
      return [
        was[0] + ratio * (end[0] - was[0]),
        was[1] + ratio * (end[1] - was[1]),
        was[2],
      ];
    }
    return {
      ...posture,
      joints: {
        ...posture.joints,
        leftShoulder: at("leftShoulder", left),
        rightShoulder: at("rightShoulder", right),
      },
    };
  };
}

/**
 * Joint angles in the rig's flexion, abduction and twist order, in degrees.
 */
type HumanTouchCrossedSupportAngles = readonly [number, number, number];

/**
 * The alternatives of `GirdlesAtBone`'s site.
 */
type GirdlesAtBone = "leftShoulder" | "rightShoulder";

/**
 * The alternatives of `GirdlesBoundsEnd`'s site.
 */
type GirdlesBoundsEnd = "min" | "max";
