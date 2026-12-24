import type {
  IAutoMovieAffordanceCoupling,
  IAutoMovieEnvironmentCoupling,
  IAutoMovieRigCouplingSum,
  IAutoMovieStagingCoupling,
  IAutoMovieStagingCouplingMember,
} from "@automovie/interface";

type Joint = IAutoMovieEnvironmentCoupling.IJoint;
type Term = IAutoMovieRigCouplingSum.ITerm<IAutoMovieStagingCouplingMember>;

/**
 * A coupling of a place as a tie of a staging: the follower less all that its leaders give is 0.
 *
 * @param as What each joint of the place is in the staging.
 */
export function followed(
  { thing, joint, follows }: IAutoMovieEnvironmentCoupling,
  as: (joint: Joint) => IAutoMovieStagingCouplingMember,
): IAutoMovieStagingCoupling["tie"] {
  const terms: readonly IAutoMovieAffordanceCoupling.ITerm<Joint>[] =
    follows.type === "sum" ? follows.terms : [follows];
  return {
    type: "sum",
    terms: [
      { coordinate: as({ thing, joint }), factor: 1 },
      ...terms.map((term): Term => ({
        coordinate: as(term.id),
        ...(term.type === "ratio"
          ? { factor: -term.ratio }
          : {
              factor: -1,
              table: {
                rows: term.table.map(({ leader, follower }) => ({ at: leader, value: follower })),
              },
            }),
        ...(term.times === undefined ? {} : { times: as(term.times) }),
      })),
    ],
    range: { least: 0, most: 0 },
  };
}
