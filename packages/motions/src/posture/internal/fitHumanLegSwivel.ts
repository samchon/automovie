import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanLegChain,
  IAutoMoviePose,
  IAutoMoviePoseResolution,
  IAutoMovieQuaternion,
  IAutoMovieSeededChainFit,
  IAutoMovieVector3,
} from "@automovie/interface";

import { applyHumanLimbFit } from "./applyHumanLimbFit";
import { poseBones } from "./poseBones";
import { prepareHumanPoseResolution } from "./prepareHumanPoseResolution";
import { readHumanLegSwivel } from "./readHumanLegSwivel";

/*
 * The posture's own leg fit (`applyHumanLimbFit`, the fit a resolve runs) on
 * a pelvis, read as a branch and a swivel.
 * Parameter body: The body.
 * Parameter side: The leg.
 * Parameter pelvis: The pelvis's world rotation.
 * Parameter hip: The hip joint, world metres.
 * Parameter target: The ankle's target, world metres.
 * Parameter bend: The point the knee bends toward, world metres.
 * Parameter rotation: The foot's world rotation.
 * Returns: The fit's branch and swivel.
 */
export function fitHumanLegSwivel(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
  pelvis: IAutoMovieQuaternion,
  hip: IAutoMovieVector3,
  target: IAutoMovieVector3,
  bend: IAutoMovieVector3,
  rotation: IAutoMovieQuaternion,
): IAutoMovieMotionHumanLegChain.ISwivel {
  const resolution: IAutoMoviePoseResolution.Getter =
    prepareHumanPoseResolution();
  const restHip: IAutoMovieVector3 = body.rest.get(`${side}UpperLeg`)!;
  const hips: IAutoMoviePose = {
    skeleton: body.skeleton.id,
    root: {
      translation: AutoMovieEngineVector3.subtract(
        hip,
        AutoMovieEngineQuaternion.rotateVector(pelvis, restHip),
      ),
      rotation: pelvis,
      scale: { x: 1, y: 1, z: 1 },
    },
    joints: [],
  };
  const requested: ReadonlySet<AutoMovieHumanoidBone> =
    new Set<AutoMovieHumanoidBone>([
      "hips",
      `${side}UpperLeg`,
      `${side}LowerLeg`,
      `${side}Foot`,
    ]);
  const fitted: IAutoMovieSeededChainFit = applyHumanLimbFit(
    body,
    hips,
    side === "left" ? "leftLeg" : "rightLeg",
    { point: target, bend, rotation },
    [],
    undefined,
    undefined,
    resolution,
  );
  return readHumanLegSwivel(
    body,
    side,
    poseBones(body, fitted.pose, resolution(), requested),
  );
}
