import { AutoMovieEngineBoneIndex } from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanHand,
  IAutoMovieMotionHumanPosture,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
} from "@automovie/interface";

import { preparePoseBones } from "../body-kinematics/preparePoseBones";
import { prepareResolveHumanPosture } from "../body-kinematics/prepareResolveHumanPosture";
import { prepareFrame as humanHandPrepareFrame } from "../hand-placement/human-hand/prepareFrame";
import type { ISprintSetFit } from "./ISprintSetFit";
import type { ISprintSetPalm } from "./ISprintSetPalm";

/** Read the fitted pose's hands, hips and feet from displayed bones. */
export function prepareReadSprintSetFit(
  body: IAutoMovieMotionHumanBody,
): (posture: IAutoMovieMotionHumanPosture) => ISprintSetFit {
  const resolve: ReturnType<typeof prepareResolveHumanPosture> =
    prepareResolveHumanPosture(body);
  const bonesOf: ReturnType<typeof preparePoseBones> = preparePoseBones(body, [
    "hips",
    "leftHand",
    "rightHand",
    "leftFoot",
    "rightFoot",
  ]);
  const palms: Record<
    AutoMovieHumanSide,
    ReturnType<typeof humanHandPrepareFrame>
  > = {
    left: humanHandPrepareFrame(body, "left", "palm", "bridge"),
    right: humanHandPrepareFrame(body, "right", "palm", "bridge"),
  };
  return (posture: IAutoMovieMotionHumanPosture): ISprintSetFit => {
    const bones: IAutoMovieResolvedBones = bonesOf(resolve(posture).pose);
    function palm(side: AutoMovieHumanSide): ISprintSetPalm {
      const at: IAutoMovieMotionHumanHand.IFrame = palms[side](bones);
      return { point: at.point, facing: at.normal, forward: at.forward };
    }
    const left: IAutoMovieResolvedBone =
      bones[AutoMovieEngineBoneIndex.leftFoot]!;
    const right: IAutoMovieResolvedBone =
      bones[AutoMovieEngineBoneIndex.rightFoot]!;
    return {
      hips: bones[AutoMovieEngineBoneIndex.hips]!.worldPosition,
      pitch: posture.pitch,
      joints: posture.joints,
      palms: { left: palm("left"), right: palm("right") },
      feet: {
        left: { ankle: left.worldPosition, rotation: left.worldRotation },
        right: { ankle: right.worldPosition, rotation: right.worldRotation },
      },
    };
  };
}
