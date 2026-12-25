import type {
  IAutoMovieEnvironmentCoupling,
  IAutoMovieStagingCoupling,
  IAutoMovieStagingCouplingMember,
} from "@automovie/interface";

/**
 * A coupling of a place as a tie of a staging, which has the same forms.
 *
 * @param members What each joint of the place is in the staging.
 */
export function followed(
  coupling: IAutoMovieEnvironmentCoupling,
  members: readonly followed.IMember[],
): IAutoMovieStagingCoupling["tie"] {
  const memberOf = (joint: IAutoMovieEnvironmentCoupling.IJoint): IAutoMovieStagingCouplingMember => {
    const found: followed.IMember | undefined = members.find(
      ({ joint: listed }) => listed.joint === joint.joint
        && listed.thing.length === joint.thing.length
        && listed.thing.every((part, index) => part === joint.thing[index]),
    );
    if (found === undefined) throw new Error(`The coupling joint "${joint.thing.join("/")}.${joint.joint}" is missing from members.`);
    return found.as;
  };
  if (coupling.type === "table") {
    const { type, leader, follower, rows } = coupling;
    return { type, leader: memberOf(leader), follower: memberOf(follower), rows };
  }
  const { type, terms, range } = coupling;
  return {
    type,
    terms: terms.map(({ coordinate, times, ...term }) => ({
      ...term,
      coordinate: memberOf(coordinate),
      ...(times && { times: memberOf(times) }),
    })),
    range,
  };
}
export namespace followed {
  /** One joint of a place with its member in the staging. */
  export interface IMember {
    readonly joint: IAutoMovieEnvironmentCoupling.IJoint;
    readonly as: IAutoMovieStagingCouplingMember;
  }
}
