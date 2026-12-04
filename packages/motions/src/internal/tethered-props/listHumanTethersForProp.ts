import type {
  IAutoMovieMotionHumanPerformanceState,
  IAutoMovieMotionHumanProp,
  IAutoMovieMotionHumanTether,
} from "@automovie/interface";

/** Collect lines targeting a prop in owner and declaration order. */
export function listHumanTethersForProp(
  prop: IAutoMovieMotionHumanProp,
  props: readonly IAutoMovieMotionHumanProp[],
): IAutoMovieMotionHumanPerformanceState.ITethered[] {
  return props.flatMap(
    (
      owner: IAutoMovieMotionHumanProp,
    ): IAutoMovieMotionHumanPerformanceState.ITethered[] =>
      (owner.tethers ?? [])
        .filter(
          (tether: IAutoMovieMotionHumanTether): boolean =>
            tether.to.prop === prop.subject,
        )
        .map(
          (
            tether: IAutoMovieMotionHumanTether,
          ): IAutoMovieMotionHumanPerformanceState.ITethered => ({
            owner,
            tether,
          }),
        ),
  );
}
