import type {
  IAutoMovieEnvironmentCoupling,
  IAutoMovieStagingCoupling,
  IAutoMovieStagingCouplingMember,
} from "@automovie/interface";

/**
 * A coupling of a place as a tie of a staging, which has the same forms.
 *
 * @param as What each joint of the place is in the staging.
 */
export function followed(
  coupling: IAutoMovieEnvironmentCoupling,
  as: (joint: IAutoMovieEnvironmentCoupling.IJoint) => IAutoMovieStagingCouplingMember,
): IAutoMovieStagingCoupling["tie"] {
  if (coupling.type === "table") {
    const { type, leader, follower, rows } = coupling;
    return { type, leader: as(leader), follower: as(follower), rows };
  }
  const { type, terms, range } = coupling;
  return {
    type,
    terms: terms.map(({ coordinate, times, ...term }) => ({
      ...term,
      coordinate: as(coordinate),
      ...(times && { times: as(times) }),
    })),
    range,
  };
}
