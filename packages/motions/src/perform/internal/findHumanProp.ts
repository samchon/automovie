import type { IAutoMovieMotionHumanPerformanceState } from "@automovie/interface";

/*
 * A prop's state in the list of the props the performance declares; none for a
 * subject it declares none under.
 */
export function findHumanProp(
  self: Pick<IAutoMovieMotionHumanPerformanceState, "props">,
  subject: string,
): IAutoMovieMotionHumanPerformanceState.IPropState | undefined {
  return self.props.find(
    ({ prop }: IAutoMovieMotionHumanPerformanceState.IPropState): boolean =>
      prop.subject === subject,
  );
}
