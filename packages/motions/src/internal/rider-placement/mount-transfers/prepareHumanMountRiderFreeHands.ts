import { AutoMovieEngineBoneIndex } from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
} from "@automovie/interface";

import { preparePoseBones } from "../../../posture/internal/preparePoseBones";
import { prepareResolveHumanPosture } from "../../../posture/internal/prepareResolveHumanPosture";
import type { IHumanMountRiderFree } from "./HumanMountRider";
import { prepareHumanMountedPathsWithout } from "../equestrian/HumanMountedPaths";

/*
 * The wrists as the posture shows them, before either grip is assigned: an arm
 * the posture already places, such as a hand resting on a thigh, starts from
 * there. A hand whose arm goal the posture gives in the world, turned, is where
 * that goal puts it, the wrist on its point turned to its rotation, the arm
 * fit's own closed-form answer, so no read fits that arm again; the others are
 * read off the posture resolved without those arms.
 * Parameter body: The body.
 * Parameter requested: The wrist bones asked for.
 * Returns: A reader of the posture, giving the free wrists by bone index.
 */
export function prepareHumanMountRiderFreeHands(
  body: IAutoMovieMotionHumanBody,
  requested: readonly AutoMovieHumanoidBone[],
): (
  posture: IAutoMovieMotionHumanPosture,
) => readonly (IHumanMountRiderFree | undefined)[] {
  const wrists: IWrist[] = requested.map(
    (bone: AutoMovieHumanoidBone): IWrist => {
      const left: boolean = bone.startsWith("left");
      return {
        bone,
        left,
        index: AutoMovieEngineBoneIndex[bone],
        elbow: left ? "leftLowerArm" : "rightLowerArm",
        elbowIndex: left
          ? AutoMovieEngineBoneIndex.leftLowerArm
          : AutoMovieEngineBoneIndex.rightLowerArm,
        resolve: prepareResolveHumanPosture(body, [bone]),
      };
    },
  );
  // The posture resolved for every wrist asked for, where each is left to read.
  const resolveAll: ReturnType<typeof prepareResolveHumanPosture> =
    prepareResolveHumanPosture(body, requested);
  // The arms a posture already places are taken out of the posture the others are read from.
  const withoutLeft = prepareHumanMountedPathsWithout(["leftArm"]);
  const withoutRight = prepareHumanMountedPathsWithout(["rightArm"]);
  const withoutBoth = prepareHumanMountedPathsWithout(["leftArm", "rightArm"]);
  const read = preparePoseBones(body, [
    ...wrists.map((wrist: IWrist): AutoMovieHumanoidBone => wrist.bone),
    ...wrists.map((wrist: IWrist): AutoMovieHumanoidBone => wrist.elbow),
  ]);
  return (
    posture: IAutoMovieMotionHumanPosture,
  ): readonly (IHumanMountRiderFree | undefined)[] => {
    const out: (IHumanMountRiderFree | undefined)[] = [];
    const rest: IWrist[] = [];
    let givenLeft: boolean = false;
    let givenRight: boolean = false;
    for (const wrist of wrists) {
      const goal: IAutoMovieHumanLimbGoal | undefined = wrist.left
        ? posture.limbs.leftArm
        : posture.limbs.rightArm;
      if (
        goal !== undefined &&
        goal.on === undefined &&
        goal.rotation !== undefined
      ) {
        out[wrist.index] = {
          position: goal.point,
          rotation: goal.rotation,
          pole: goal.bend,
        };
        if (wrist.left) givenLeft = true;
        else givenRight = true;
      } else rest.push(wrist);
    }
    if (rest.length === 0) return out;
    const limbs: IAutoMovieMotionHumanPosture["limbs"] = givenLeft
      ? givenRight
        ? withoutBoth(posture.limbs)
        : withoutLeft(posture.limbs)
      : givenRight
        ? withoutRight(posture.limbs)
        : { ...posture.limbs };
    // At most two wrists are asked for, so the ones left to read are the one or
    // the two.
    const bones: IAutoMovieResolvedBones = read(
      (rest.length === wrists.length ? resolveAll : rest[0]!.resolve)({
        ...posture,
        limbs,
      }).pose,
    );
    for (const wrist of rest) {
      const found: IAutoMovieResolvedBone = bones[wrist.index]!;
      const elbow: IAutoMovieResolvedBone | undefined =
        bones[wrist.elbowIndex];
      out[wrist.index] = {
        position: found.worldPosition,
        rotation: found.worldRotation,
        ...(elbow === undefined ? {} : { pole: elbow.worldPosition }),
      };
    }
    return out;
  };
}

/*
 * A requested wrist: its bone, its side, its index and its elbow's bone.
 */
interface IWrist {
  bone: AutoMovieHumanoidBone;
  left: boolean;
  index: number;
  elbow: AutoMovieHumanoidBone;
  elbowIndex: number;
  resolve: ReturnType<typeof prepareResolveHumanPosture>;
}
