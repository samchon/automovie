import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanPreparedTrack,
} from "@automovie/interface";

import { prepareHumanRootChange } from "../action-preparation/prepareHumanRootChange";
import type { IHumanChangeKey } from "./IHumanChangeKey";
import { prepareHumanJointChange } from "./prepareHumanJointChange";

/*
 * Additive layers store the difference from a reference, as in ozz-animation
 * 744eb9d, include/ozz/animation/offline/additive_animation_builder.h.
 */
/**
 * Prepare keyed postures as additive changes over the motion beneath.
 *
 * The root and joint differences ride their base. A fixed wrist can test
 * its shoulder on these tracks before the planted legs need a trajectory.
 */
export function prepareHumanTrunkChange(
  keys: readonly IHumanChangeKey[],
  start: number,
  end: number,
): IAutoMovieMotionHumanPreparedTrack[] {
  return [
    ...prepareHumanRootChange(keys, start, end),
    // Each joint once, at the first key that changes it.
    ...keys.flatMap(
      (
        { changed }: IHumanChangeKey,
        k: number,
      ): IAutoMovieMotionHumanPreparedTrack[] =>
        (Object.keys(changed.joints) as AutoMovieHumanoidBone[]).flatMap(
          (bone: AutoMovieHumanoidBone): IAutoMovieMotionHumanPreparedTrack[] =>
            keys
              .slice(0, k)
              .some(
                (before: IHumanChangeKey): boolean =>
                  bone in before.changed.joints,
              )
              ? []
              : prepareHumanJointChange(keys, bone, start, end),
        ),
    ),
  ];
}
