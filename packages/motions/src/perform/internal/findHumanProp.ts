import type { IAutoMovieMotionHumanPerformanceState } from "@automovie/interface";

import { HumanPerformanceIndex } from "./HumanPerformanceIndex";

/*
 * A prop's state in the list of the props the performance declares; none for a
 * subject it declares none under.
 */
export function findHumanProp(
  self: Pick<IAutoMovieMotionHumanPerformanceState, "props">,
  subject: string,
): IAutoMovieMotionHumanPerformanceState.IPropState | undefined {
  return self.props[findHumanPropSlot(self, subject)];
}

/** The declaration-order slot of a prop, or -1 when absent. */
export function findHumanPropSlot(
  self: Pick<IAutoMovieMotionHumanPerformanceState, "props">,
  subject: string,
): number {
  const indexed: HumanPerformanceIndex.IIndex | undefined =
    HumanPerformanceIndex.of(self);
  return indexed === undefined
    ? self.props.findIndex(
        ({ prop }: IAutoMovieMotionHumanPerformanceState.IPropState): boolean =>
          prop.subject === subject,
      )
    : (indexed.props.get(subject) ?? -1);
}
