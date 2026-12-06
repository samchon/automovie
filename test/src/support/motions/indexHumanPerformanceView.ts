import type {
  IAutoMovieMotionHumanPerformanceState,
  IAutoMovieMotionHumanSegment,
} from "@automovie/interface";

import type { IHumanActionIndex } from "../../../../packages/motions/src/internal/action-placement/IHumanActionIndex";
import type { IHumanPerformanceIndex } from "../../../../packages/motions/src/internal/action-placement/IHumanPerformanceIndex";
import type { IHumanPerformanceState } from "../../../../packages/motions/src/internal/performance-state/IHumanPerformanceState";

/**
 * A hand-built performance state with the index of its own collections.
 *
 * A suite that replaces the cast, props or anchors of a resolved state indexes
 * them as placement would: each subject at its first slot, each anchor at its
 * last placement, and each person's primary and riding actions by id and
 * first entry.
 */
export function indexHumanPerformanceView(
  view: IAutoMovieMotionHumanPerformanceState,
): IHumanPerformanceState {
  const index: IHumanPerformanceIndex = {
    people: new Map(),
    props: new Map(),
    anchors: new Map(),
    actions: new Map(),
  };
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
  for (const anchor of view.anchors) index.anchors.set(anchor.id, anchor);
  for (const person of view.people) {
    const actions: IHumanActionIndex = {
      occurrences: new Map(),
      segments: new Map(),
      overlays: new Map(),
    };
    for (const [placed, segments] of [
      [actions.segments, person.segments],
      [actions.overlays, person.overlays],
    ] as const)
      for (const segment of segments) {
        actions.occurrences.set(
          segment.id,
          (actions.occurrences.get(segment.id) ?? 0) + 1,
        );
        if (!placed.has(segment.entry)) placed.set(segment.entry, segment);
      }
    index.actions.set(person, actions);
  }
  return { ...view, index };
}
