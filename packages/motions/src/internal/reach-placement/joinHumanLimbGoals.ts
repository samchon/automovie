import {
  AutoMovieCoreFilmTolerance,
  AutoMovieCoreQuaternion,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  IAutoMovieHumanLimbGoal,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareHumanContactFreedomHeld } from "../contact-freedom/prepareHumanContactFreedomHeld";
import type { IHumanLimbGoalGap } from "./IHumanLimbGoalGap";

/**
 * What keeps two goals of one limb from sharing a pose at one instant.
 *
 * They share one when the pose either of them names also meets the other: its
 * contact on the site, every turn its freedom holds, and a placed middle joint
 * where the other places it. A turn the contact leaves free is no gap, and a
 * middle joint that only guides the fit binds nothing. Goals that could meet
 * only in a third pose count as apart, since neither states that pose.
 *
 * @returns The smaller gap of the two directions, or `null` when they join.
 */
export function joinHumanLimbGoals(
  a: IAutoMovieHumanLimbGoal,
  b: IAutoMovieHumanLimbGoal,
): IHumanLimbGoalGap | null {
  const gaps: readonly IHumanLimbGoalGap[] = [measure(a, b), measure(b, a)];
  return gaps.some(
    ({ distance, turn, bend }: IHumanLimbGoalGap): boolean =>
      distance <= AutoMovieCoreFilmTolerance.SITE &&
      turn <= AutoMovieCoreFilmTolerance.SITE_ATTITUDE &&
      bend <= AutoMovieCoreFilmTolerance.SITE,
  )
    ? null
    : gaps[0]!.distance + gaps[0]!.bend <= gaps[1]!.distance + gaps[1]!.bend
      ? gaps[0]!
      : gaps[1]!;
}

/** How far the pose `at` names stands from what `goal` holds. */
function measure(
  goal: IAutoMovieHumanLimbGoal,
  at: IAutoMovieHumanLimbGoal,
): IHumanLimbGoalGap {
  const asked: IAutoMovieQuaternion | undefined = goal.rotation;
  const hand: IAutoMovieQuaternion | undefined = at.rotation;
  const turned: boolean = asked !== undefined && hand !== undefined;
  return {
    distance: AutoMovieCoreVector3.distance(
      turned ? site(goal.point, asked!, goal.contact) : goal.point,
      turned ? site(at.point, hand!, goal.contact) : at.point,
    ),
    turn: turned
      ? AutoMovieCoreQuaternion.angle(
          prepareHumanContactFreedomHeld(goal.freedom)(asked!, hand!),
          hand!,
        ) *
        (180 / Math.PI)
      : 0,
    bend:
      goal.bendPlaced === true && at.bendPlaced === true
        ? AutoMovieCoreVector3.distance(goal.bend, at.bend)
        : 0,
  };
}

/** Where a contact of the end joint's rest frame stands in the world. */
function site(
  point: IAutoMovieVector3,
  rotation: IAutoMovieQuaternion,
  contact: IAutoMovieVector3 | undefined,
): IAutoMovieVector3 {
  return contact === undefined
    ? point
    : AutoMovieCoreVector3.add(
        point,
        AutoMovieCoreQuaternion.rotateVector(rotation, contact),
      );
}
