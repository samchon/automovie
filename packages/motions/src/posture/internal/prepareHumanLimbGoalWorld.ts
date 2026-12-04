import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanLimb,
  AutoMovieHumanoidBone,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanColliders,
  IAutoMoviePlantChain,
  IAutoMoviePose,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import { humanLimbChain } from "./humanLimbChain";
import { preparePoseBones } from "../../internal/body-kinematics/preparePoseBones";

/*
 * A limb goal in world terms: unchanged when it has no `on` bone, otherwise
 * its point and bend carried from the bone's posed frame to the world
 * (`p_world = P + R p`) and its rotation composed after the bone's (`R q`),
 * with the bone placed by the given pose. The attachment is refused for a
 * bone of the limb's own chain (its upper bone, its lower bone or its end),
 * because fitting the limb moves that bone and the goal would chase itself.
 * Parameter body: The performer's body.
 * Parameter limb: The limb the goal is for.
 * Returns: The reader of the goal with world point, bend and rotation and no
 * `on`, from the pose that places the attachment bone, before the limb is
 * fitted, the goal, attached or not, and an optional exact FK containing the
 * attachment bone for this body/pose and canonical mappings, shared only
 * within the current fit operation. A caller repeating the placement at
 * other points can take the same frame's point reader.
 * When the goal is attached to a bone of its own limb's
 * chain, or to a bone the rig lacks.
 */
export function prepareHumanLimbGoalWorld(
  body: IAutoMovieMotionHumanBody,
  limb: AutoMovieHumanLimb,
): (
  pose: IAutoMoviePose,
  goal: IAutoMovieHumanLimbGoal,
  readAuthored?: () => IAutoMovieResolvedBones,
  readPoint?: (place: IPlace) => void,
) => IAutoMovieHumanLimbGoal {
  const own: IAutoMoviePlantChain = humanLimbChain(limb);
  return (
    pose: IAutoMoviePose,
    goal: IAutoMovieHumanLimbGoal,
    readAuthored?: () => IAutoMovieResolvedBones,
    readPoint?: (place: IPlace) => void,
  ): IAutoMovieHumanLimbGoal => {
    const on: AutoMovieHumanoidBone | undefined = goal.on;
    if (on === undefined) {
      readPoint?.(worldPoint);
      return goal;
    }
    if (on === own.upper || on === own.lower || on === own.effector)
      throw new Error(
        `A ${limb} goal cannot be attached to ${on}, a bone of its own chain`,
      );
    const frame: IAutoMovieResolvedBone | undefined = (
      readAuthored === undefined
        ? preparePoseBones(body, [on])(pose)
        : readAuthored()
    )[AutoMovieEngineBoneIndex[on]];
    if (frame === undefined)
      throw new Error(`A ${limb} goal is attached to ${on}, which the rig lacks`);
    const place = preparePlace(frame);
    const collider = clearanceOnReader(frame, place);
    readPoint?.(place);
    const { on: _attached, clearanceOn, ...rest }: IAutoMovieHumanLimbGoal =
      goal;
    return {
      ...rest,
      point: place(goal.point),
      bend: place(goal.bend),
      ...(clearanceOn === undefined
        ? {}
        : {
            clear: [...(rest.clear ?? []), ...clearanceOn.clear.map(collider)],
            rests: [...(rest.rests ?? []), ...clearanceOn.rests.map(collider)],
          }),
      ...(goal.rotation === undefined
        ? {}
        : {
            rotation: AutoMovieEngineQuaternion.normalize(
              AutoMovieEngineQuaternion.multiply(
                frame.worldRotation,
                goal.rotation,
              ),
            ),
          }),
    };
  };
}

type IPlace = (point: IAutoMovieVector3) => IAutoMovieVector3;

function worldPoint(point: IAutoMovieVector3): IAutoMovieVector3 {
  return point;
}

/*
 * A point of a bone's frame in the world.
 */
function preparePlace(
  frame: IAutoMovieResolvedBone,
): (p: IAutoMovieVector3) => IAutoMovieVector3 {
  return (p: IAutoMovieVector3): IAutoMovieVector3 =>
    AutoMovieEngineVector3.add(
      frame.worldPosition,
      AutoMovieEngineQuaternion.rotateVector(frame.worldRotation, p),
    );
}

/*
 * A collider of a bone's frame in the world.
 */
function clearanceOnReader(
  frame: IAutoMovieResolvedBone,
  place: IPlace,
): (
  segment: IAutoMovieMotionHumanColliders.IPlaced,
) => IAutoMovieMotionHumanColliders.IPlaced {
  const placed = new Map<IAutoMovieMotionHumanColliders.IPlaced, IAutoMovieMotionHumanColliders.IPlaced>();
  return (segment: IAutoMovieMotionHumanColliders.IPlaced): IAutoMovieMotionHumanColliders.IPlaced => {
    const prior: IAutoMovieMotionHumanColliders.IPlaced | undefined = placed.get(
      segment,
    );
    if (prior !== undefined) return prior;
    const next: IAutoMovieMotionHumanColliders.IPlaced = {
      ...segment,
      pose: {
        position: place(segment.pose.position),
        rotation: AutoMovieEngineQuaternion.normalize(
          AutoMovieEngineQuaternion.multiply(
            frame.worldRotation,
            segment.pose.rotation,
          ),
        ),
      },
    };
    placed.set(segment, next);
    return next;
  };
}
