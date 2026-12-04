import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanExerciseKey,
} from "@automovie/interface";

import { prepareHumanColliderMinima } from "../../collider-placement/bounds/prepareHumanColliderMinima";
import { prepareWorkoutKeyFrames } from "../../workout-planning/prepareWorkoutKeyFrames";

/**
 * Roll a side plank until its two supports are level.
 *
 * Compare the lowest points of both sets of supporting colliders. A negative
 * roll in degrees tilts the body left.
 */
export function prepareWorkoutRolledPlank(
  body: IAutoMovieMotionHumanBody,
  on: RegExp,
  key: (roll: number) => IAutoMovieMotionHumanExerciseKey.IKey,
): IAutoMovieMotionHumanExerciseKey.IKey {
  const read: ReturnType<typeof prepareWorkoutKeyFrames> =
    prepareWorkoutKeyFrames(body);
  // How far the bearing bones' lowest point lies above the feet's, read by
  // the collider floor minimum's one owner over the two groups.
  // The colliders once each, in the order they first stand.
  const colliders: AutoMovieHumanoidBone[] = [
    ...body.colliders.bones,
  ].filter(
    (
      value: AutoMovieHumanoidBone,
      at: number,
      list: readonly AutoMovieHumanoidBone[],
    ): boolean => list.indexOf(value) === at,
  );
  const minima: ReturnType<typeof prepareHumanColliderMinima> =
    prepareHumanColliderMinima(body, [
      colliders.filter((bone: AutoMovieHumanoidBone): boolean =>
        on.test(bone),
      ),
      colliders.filter((bone: AutoMovieHumanoidBone): boolean =>
        /(Foot|Toes)$/.test(bone),
      ),
    ]);
  function above(roll: number): number {
    const [bearing, feet]: number[] = minima(read(key(roll)).bones);
    return bearing! - feet!;
  }
  let upright: number = 0;
  let side: number = -90;
  for (let i: number = 0; i < 20; i++) {
    const middle: number = (upright + side) / 2;
    if (above(middle) > 0) upright = middle;
    else side = middle;
  }
  return key((upright + side) / 2);
}
