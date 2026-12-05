import type { IHumanMountedMembersSupport } from "./IHumanMountedMembersSupport";

/*
 * The records of HumanMountedMembers and the parts the admission shares.
 */
/**
 * The supports a mounted performance holds.
 */
export interface IHumanMountedMembersMembers {
  /**
   * The supports held at the start.
   */
  held: IHumanMountedMembersSupport[];

  /**
   * Each figure's supports.
   */
  members: IHumanMountedMembersSupport[][];
}
