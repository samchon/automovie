import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieMotionPropLaunch,
  IAutoMovieResolvedBone,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { HUMAN_ARM_TRAJECTORY_TOUCH } from "../../body-kinematics/HUMAN_ARM_TRAJECTORY_TOUCH";
import { prepareHumanCollidersDistance } from "../../collider-distance/prepareHumanCollidersDistance";
import { prepareHumanPerformanceBones } from "../../human-performance-reading/prepareHumanPerformanceBones";
import { readHumanPerformancePerson } from "../../human-performance-reading/readHumanPerformancePerson";
import type { IHumanPerformanceState } from "../../performance-state/IHumanPerformanceState";

/*
 * Assign a spherical prop's receiving hands to its staged capture during their
 * fitted approach. The other surfaces still compete for first contact. The
 * completed capture must reach the same ball frame with each designated hand on
 * the ball's surface.
 */

/**
 * Compare the physical hand displayed at the film second to the sphere.
 */
export function prepareTouches(
  self: IHumanPerformanceState,
  subject: string,
  side: AutoMovieHumanSide,
  sphere: NonNullable<IAutoMovieMotionPropLaunch["sphere"]>,
): (t: number, frame: IAutoMovieRigidTransform) => boolean {
  const { body } = readHumanPerformancePerson(self, subject).performer;
  const hand: AutoMovieHumanoidBone = `${side}Hand`;
  const index: number = AutoMovieEngineBoneIndex[hand];
  const requested: readonly AutoMovieHumanoidBone[] = [hand];
  const collides: boolean = body.colliders.bones.includes(hand);
  const shown: ReturnType<typeof prepareHumanPerformanceBones> =
    prepareHumanPerformanceBones(self, subject, requested);
  const distanceOf: ReturnType<typeof prepareHumanCollidersDistance> =
    prepareHumanCollidersDistance(body);
  return (t: number, frame: IAutoMovieRigidTransform): boolean => {
    const fitted: IAutoMovieResolvedBone | undefined = shown(t)[index];
    if (fitted === undefined || !collides) return false;

    const centre: IAutoMovieVector3 = AutoMovieEngineVector3.add(
      frame.position,
      AutoMovieEngineQuaternion.rotateVector(frame.rotation, sphere.centre),
    );
    const only: (IAutoMovieResolvedBone | undefined)[] = [];
    only[index] = fitted;
    return (
      distanceOf(only)(centre).distance <=
      sphere.radius + HUMAN_ARM_TRAJECTORY_TOUCH / 1000
    );
  };
}
