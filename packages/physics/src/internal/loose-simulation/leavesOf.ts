import type { ILooseEnd } from "./ILooseEnd";

/**
 * List what tells where an end is: the end itself, or everything from which it is placed.
 *
 * @param isBorne Whether only those count that can carry it. What it is aimed at places it and carries nothing.
 */
export function leavesOf(
  end: ILooseEnd,
  isBorne: boolean = false,
): readonly ILooseEnd[] {
  return end.made
    ? end.made.members.flatMap((member) =>
        isBorne && member.weight === 0 ? [] : leavesOf(member.end, isBorne),
      )
    : [end];
}
