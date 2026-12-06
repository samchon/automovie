import {
  AutoMovieEngineMath,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanBody,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import { UP as HUMAN_CUSTODY_UP } from "../reference-frames/UP";
import { prepareOffset as humanHandPrepareOffset } from "../hand-placement/human-hand/prepareOffset";

/**
 * The arm goal that keeps a held prop upright: the least turn of the hand
 * about its grip socket that brings the prop's own +Y onto the world's up,
 * which leaves the prop's yaw where the hand put it (the swing of a
 * swing-twist split). The grip socket stays where the goal puts it, so the
 * prop does not move, only turns. A goal attached to a bone, or one with no
 * rotation, is returned unchanged: there is no world rotation to correct.
 *
 * Parameter offset: The prop's frame in the hand's grip frame.
 */
export function prepareHumanCustodyUpright(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
  offset: IAutoMovieRigidTransform,
): (goal: IAutoMovieHumanLimbGoal) => IAutoMovieHumanLimbGoal {
  const socket: IAutoMovieVector3 = humanHandPrepareOffset(
    body,
    side,
    "grip",
  )().point;
  return (goal: IAutoMovieHumanLimbGoal): IAutoMovieHumanLimbGoal => {
    if (goal.on !== undefined || goal.rotation === undefined) return goal;
    const hand: IAutoMovieQuaternion = goal.rotation;
    const grip: IAutoMovieVector3 = AutoMovieEngineVector3.add(
      goal.point,
      AutoMovieEngineQuaternion.rotateVector(hand, socket),
    );
    const prop: IAutoMovieQuaternion = AutoMovieEngineQuaternion.multiply(
      hand,
      offset.rotation,
    );
    const up: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
      prop,
      HUMAN_CUSTODY_UP,
    );
    const turned: IAutoMovieQuaternion = AutoMovieEngineQuaternion.normalize(
      AutoMovieEngineQuaternion.multiply(
        AutoMovieEngineMath.rotationBetween(up, HUMAN_CUSTODY_UP),
        hand,
      ),
    );
    return {
      ...goal,
      point: AutoMovieEngineVector3.subtract(
        grip,
        AutoMovieEngineQuaternion.rotateVector(turned, socket),
      ),
      rotation: turned,
    };
  };
}
