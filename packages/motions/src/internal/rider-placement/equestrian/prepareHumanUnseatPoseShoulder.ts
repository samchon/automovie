import { AutoMovieEngineBoneIndex } from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieVector3,
} from "@automovie/interface";
import { preparePoseBones } from "../../../posture/internal/preparePoseBones";
import { prepareResolveHumanPosture } from "../../../posture/internal/prepareResolveHumanPosture";

/*
 * A posture's shoulder joint on a side, where its trunk places it.
 * Parameter body: The body.
 * Parameter side: The side.
 * Returns: A reader of the posture, giving world metres.
 */
export function prepareHumanUnseatPoseShoulder(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
): (posture: IAutoMovieMotionHumanPosture) => IAutoMovieVector3 {
  // The joint where the posture's trunk actually places it, resolved for the upper arm alone, its limbs' goals left out.
  const left: boolean = side === "left";
  const bone: AutoMovieHumanoidBone = left ? "leftUpperArm" : "rightUpperArm";
  const index: number = left
    ? AutoMovieEngineBoneIndex.leftUpperArm
    : AutoMovieEngineBoneIndex.rightUpperArm;
  const requested: readonly AutoMovieHumanoidBone[] = [bone];
  const read = preparePoseBones(body, requested);
  const resolve: ReturnType<typeof prepareResolveHumanPosture> =
    prepareResolveHumanPosture(body, requested);
  return (posture: IAutoMovieMotionHumanPosture): IAutoMovieVector3 =>
    read(resolve({ ...posture, limbs: {} }).pose)[index]!.worldPosition;
}
