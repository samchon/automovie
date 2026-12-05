import type { IHumanMountedMembersSupport } from "./IHumanMountedMembersSupport";

/**
 * Whether two supports are one.
 */
export function humanMountedMembersSame(a: IHumanMountedMembersSupport, b: IHumanMountedMembersSupport): boolean {
  return a.part === b.part && a.point === b.point;
}
