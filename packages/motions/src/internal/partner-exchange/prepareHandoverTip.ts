import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieQuaternion,
} from "@automovie/interface";
import { AutoMovieEngineBoneIndex } from "@automovie/engine";
import { preparePoseBones } from "../../posture/internal/preparePoseBones";
import { prepareResolveHumanPosture } from "../../posture/internal/prepareResolveHumanPosture";
import { readHandoverUprightAngle } from "./readHandoverUprightAngle";

/*
 * How far a posture tips what its hand holds upright: the angle the hand's
 * asked rotation, as the arm reaches it, turns the world's up through.
 * Parameter body: The body.
 * Parameter side: The hand.
 * Returns: From the posture, whose arm goal asks the hand's rotation,
 * degrees; infinite when the goal asks no rotation.
 */
export function prepareHandoverTip(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
): (posture: IAutoMovieMotionHumanPosture) => number {
  const hand: number = AutoMovieEngineBoneIndex[`${side}Hand`];
  const readHand: ReturnType<typeof preparePoseBones> = preparePoseBones(
    body,
    [`${side}Hand`],
  );
  const resolve: ReturnType<typeof prepareResolveHumanPosture> =
    prepareResolveHumanPosture(body);
  return (posture: IAutoMovieMotionHumanPosture): number => {
    const asked: IAutoMovieQuaternion | undefined = (
      side === "left" ? posture.limbs.leftArm : posture.limbs.rightArm
    )?.rotation;
    const reached: IAutoMovieQuaternion | undefined = readHand(
      resolve(posture).pose,
    )[hand]?.worldRotation;
    return readHandoverUprightAngle(asked, reached);
  };
}
