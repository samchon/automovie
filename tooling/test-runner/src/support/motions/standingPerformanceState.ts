import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPerformer,
  IAutoMovieMotionHumanPlaying,
  IAutoMovieMotionHumanProp,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanAuthoring,
  AutoMovieMotionHumanBase,
  AutoMovieMotionHumanChain,
  AutoMovieMotionHumanPhases,
} from "@automovie/motions";

import { HumanPerformanceState } from "../../../../../packages/motions/src/internal/performance-state/HumanPerformanceState";
import { humanFixtureBody } from "./humanFixtureBody";
import type { IHumanPerformanceState } from "../../../../../packages/motions/src/internal/performance-state/IHumanPerformanceState";

/**
 * A performance record for readers of people, segments or intents.
 * It places the stored average man at the origin facing +Z for two one-second
 * stands, with the supplied props available to the placed action context.
 *
 * @param props The props, empty by default.
 * @returns A fresh state and the first stand's context.
 */
export async function standingPerformanceState(
  props: IAutoMovieMotionHumanProp[] = [],
): Promise<standingPerformanceState.IResult> {
  const performer: IAutoMovieMotionHumanPerformer = {
    subject: "actor",
    body: await humanFixtureBody("m-average"),
    at: { x: 0, y: 0, z: 0 },
    yaw: 0,
    proficiency: { type: "level", level: "trained" },
  };
  const stand: IAutoMovieMotionHumanPlaying = {
    name: "stand",
    params: {},
    template(context: IAutoMovieMotionHumanActionContext) {
      const phases = AutoMovieMotionHumanPhases.sequence(context, {
        phases: [{ name: "held", length: 1, fixed: true, event: false }],
      });
      return AutoMovieMotionHumanAuthoring.prepare(context, {
        phases,
        base: AutoMovieMotionHumanBase.entered(context, { phases }),
        parts: [],
      });
    },
  };
  const state: IHumanPerformanceState = new HumanPerformanceState({
    seed: "standing-performance-state",
    performers: [performer],
    props,
    composition: AutoMovieMotionHumanChain.subject(performer.subject)
      .play(stand)
      .play(stand).node,
  });
  return { state, context: state.people[0]!.segments[0]!.context };
}

/** Companion types of {@link standingPerformanceState}. */
export namespace standingPerformanceState {
  /** The placed state and the first stand's context. */
  export interface IResult {
    /** The context of the first stand. */
    context: IAutoMovieMotionHumanActionContext;

    /** The placed two-second performance state. */
    state: IHumanPerformanceState;
  }
}
