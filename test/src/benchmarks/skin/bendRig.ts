import type {
  IAutoMovieRig,
  IAutoMovieRigPose,
} from "@automovie/interface";

/**
 * Bend every joint of a rig by a share of its way.
 *
 * Each joint turns about its first bounded axis from the rest value toward the
 * farther bound. An axis whose range depends on another coordinate stays at
 * rest, so the pose is one that any rig admits.
 *
 * @param share From 0, the rest, to 1, the bound.
 */
export function bendRig(
  { joints = [] }: IAutoMovieRig,
  share: number,
): IAutoMovieRigPose {
  return {
    root: null,
    values: joints.flatMap(({ id, motion }): IAutoMovieRigPose.IValue[] => {
      if (motion.type !== "axes") return [];
      for (const { id: axis, motion: moves, range, rangeBy, rest } of motion.axes)
        if (moves === "turn" && range !== null && rangeBy === undefined) {
          const { least, most } = range;
          const bound: number = most - rest > rest - least ? most : least;
          return [{ coordinate: { of: id, axis }, value: rest + share * (bound - rest) }];
        }
      return [];
    }),
  };
}
