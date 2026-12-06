import type {
  IAutoMovieMotionHumanPerformanceState,
  IAutoMovieMotionHumanSegment,
} from "@automovie/interface";

import { createHumanPerformanceIndex } from "../../../../../packages/motions/src/internal/action-placement/createHumanPerformanceIndex";
import { indexPlacedHumanAction } from "../../../../../packages/motions/src/internal/action-placement/indexPlacedHumanAction";
import type { IHumanPerformanceState } from "../../../../../packages/motions/src/internal/performance-state/IHumanPerformanceState";

/**
 * A hand-built performance state with the index of its own collections.
 *
 * A suite that replaces the cast, props or anchors of a resolved state indexes
 * them as placement does: each subject at its first slot, each anchor at its
 * last placement, and each person's primary and riding actions through
 * placement's own `indexPlacedHumanAction`.
 */
export function indexHumanPerformanceView(
  view: IAutoMovieMotionHumanPerformanceState,
): IHumanPerformanceState {
  const state: IHumanPerformanceState = {
    ...view,
    index: createHumanPerformanceIndex(),
    placements: [],
  };
  const { index } = state;
  view.people.forEach(
    ({ performer }: IAutoMovieMotionHumanSegment.IPerson, slot: number): void => {
      if (!index.people.has(performer.subject))
        index.people.set(performer.subject, slot);
    },
  );
  view.props.forEach(
    ({ prop }: IAutoMovieMotionHumanPerformanceState.IPropState, slot: number): void => {
      if (!index.props.has(prop.subject)) index.props.set(prop.subject, slot);
    },
  );
  for (const person of view.people) {
    for (const segment of person.segments)
      indexPlacedHumanAction(state, person, segment, false, undefined);
    for (const segment of person.overlays)
      indexPlacedHumanAction(state, person, segment, true, undefined);
  }
  for (const anchor of view.anchors) index.anchors.set(anchor.id, anchor);
  return state;
}
