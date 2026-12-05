import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanTouchContacts,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";

/*
 * A touch's contact windows from `ready` to `relax`: the hand's grip on what it
 * bears on, and the touching arm's segments that lie on a person's segment
 * while the hand is on its region, as a self-hug's forearms lie on each other
 * and on the chest: what a touch row declares as rests, each arm's rests, and
 * the windows.
 */

/**
 * Each arm's rests of a row's declaration.
 * Parameter declared: The row's rests; none when absent.
 * Parameter first: The leading hand.
 * Parameter both: Whether the touch moves both hands.
 * Parameter subject: The performer, whose body the arms rest on.
 * Returns: A hand's rests.
 * When a rest names the other hand's arm on a touch of
 * one hand.
 */
export function prepareHumanTouchContactsSided(
  declared:
    | readonly IAutoMovieMotionHumanTouchContacts.IDeclared[]
    | undefined,
  first: AutoMovieHumanSide,
  both: boolean,
  subject: string,
): (side: AutoMovieHumanSide) => IAutoMovieMotionHumanTouchContacts.IRest[] {
  const rests: readonly IAutoMovieMotionHumanTouchContacts.IDeclared[] =
    declared ?? [];
  if (
    !both &&
    rests.some(
      (rest: IAutoMovieMotionHumanTouchContacts.IDeclared): boolean =>
        rest.hand === "other",
    )
  )
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "rests",
      value: rests,
      reason:
        "a rest names the other hand's arm, but the touch moves one hand",
      fix: "give the other hand its region with `other`, or rest the leading arm",
    });
  function mirror(bone: AutoMovieHumanoidBone): AutoMovieHumanoidBone {
    return first === "right"
      ? bone
      : bone.startsWith("left")
        ? (`right${bone.slice(4)}` as AutoMovieHumanoidBone)
        : bone.startsWith("right")
          ? (`left${bone.slice(5)}` as AutoMovieHumanoidBone)
          : bone;
  }
  function restsOf(
    side: AutoMovieHumanSide,
  ): IAutoMovieMotionHumanTouchContacts.IRest[] {
    return rests
      .filter(
        (rest: IAutoMovieMotionHumanTouchContacts.IDeclared): boolean =>
          (rest.hand === "first") === (side === first),
      )
      .map(
        (
          rest: IAutoMovieMotionHumanTouchContacts.IDeclared,
        ): IAutoMovieMotionHumanTouchContacts.IRest => ({
          part: rest.part,
          on: mirror(rest.on),
          subject,
        }),
      );
  }
  const left: IAutoMovieMotionHumanTouchContacts.IRest[] = restsOf("left");
  const right: IAutoMovieMotionHumanTouchContacts.IRest[] = restsOf("right");
  return (
    side: AutoMovieHumanSide,
  ): IAutoMovieMotionHumanTouchContacts.IRest[] =>
    side === "left" ? left : right;
}
