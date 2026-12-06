import { AutoMovieEngineBoneIndex } from "@automovie/engine";
import type {
  AutoMovieHumanLimb,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanBody,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
} from "@automovie/interface";

import { preparePoseBones } from "../../body-kinematics/preparePoseBones";
import { humanLimbChain } from "../../limb-chain-placement/humanLimbChain";
import { prepareHumanLimbReference } from "../../mobility-aids/crutches/prepareHumanLimbReference";
import type { IWindow } from "./IWindow";

/**
 * The planted goal a limb's contact holds where a pose leaves its effector.
 *
 * Its effector and bend bones are resolved together from each pose read.
 */
export function prepareContactLimbRead(
  body: IAutoMovieMotionHumanBody,
  limb: AutoMovieHumanLimb,
): IWindow["read"] {
  const { effector, lower } = humanLimbChain(limb);
  const posed: ReturnType<typeof preparePoseBones> = preparePoseBones(body, [
    effector,
    lower,
  ]);
  const tip: number = AutoMovieEngineBoneIndex[effector];
  const bend: number = AutoMovieEngineBoneIndex[lower];
  const reference: ReturnType<typeof prepareHumanLimbReference> =
    prepareHumanLimbReference(limb);
  return (pose): IAutoMovieHumanLimbGoal => {
    const bones: IAutoMovieResolvedBones = posed(pose);
    const hand: IAutoMovieResolvedBone = bones[tip]!;
    return {
      point: hand.worldPosition,
      rotation: hand.worldRotation,
      bend: bones[bend]!.worldPosition,
      reference: reference(pose),
      planted: true,
    };
  };
}
