import type {
  IAutoMovieRig,
  IAutoMovieRigCoordinate,
  IAutoMovieRigCoupling,
  IAutoMovieRigPose,
} from "@automovie/interface";

/**
 * Bend the joints of a rig by a share of their way.
 *
 * Each joint turns about its first bounded axis from the rest value toward the
 * farther bound. An axis stays out of the pose where its range depends on
 * another coordinate, or where a coupling gives, sums or locks its value. A
 * loop between two links is not read, so the pose may open one.
 *
 * @param share From 0, the rest, to 1, the bound.
 */
export function bendRig(
  { joints = [], couplings = [] }: IAutoMovieRig,
  share: number,
): IAutoMovieRigPose {
  const bound: readonly IAutoMovieRigCoordinate[] = couplings.flatMap(boundBy);
  return {
    root: null,
    values: joints.flatMap(({ id, motion }): IAutoMovieRigPose.IValue[] => {
      if (motion.type !== "axes") return [];
      for (
        const { id: axis, motion: moves, range, rangeBy, rest } of
        motion.axes
      ) {
        if (moves !== "turn" || range === null || rangeBy !== undefined)
          continue;
        // A joint with one axis may be named without it.
        if (
          bound.some((one): boolean => one.of === id && (one.axis ?? axis) === axis)
        )
          continue;
        const { least, most } = range;
        const far: number = most - rest > rest - least ? most : least;
        return [{ coordinate: { of: id, axis }, value: rest + share * (far - rest) }];
      }
      return [];
    }),
  };
}

/** The coordinates whose values a coupling gives, sums or locks. */
function boundBy(
  coupling: IAutoMovieRigCoupling,
): readonly IAutoMovieRigCoordinate[] {
  switch (coupling.type) {
    case "table":
    case "rod":
    case "swing":
      return [coupling.follower];
    case "latch":
      return [coupling.locked];
    case "sum":
      return coupling.terms.flatMap(({ coordinate, times }) =>
        times === undefined ? [coordinate] : [coordinate, times],
      );
    case "loop":
      return [];
  }
}
