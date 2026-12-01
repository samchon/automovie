import type {
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanPerformer,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanPerformance,
  AutoMovieMotionHumanRefusal,
} from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { standingPerformanceState } from "../../internal/fixtures/standingPerformanceState";

/**
 * An action whose plan places an event outside its own duration is refused when
 * it is placed, naming the event and the action, instead of being placed with
 * an event the schedule and the readers would take as a second of another
 * action.
 *
 * A one-second law that stands still and names one event `turn` is placed for
 * the stored average man, its event at a chosen share of the action.
 *
 * Scenarios:
 *
 * 1. At share 0, 0.5 and 1 the action is placed.
 * 2. At share 1.5, -0.25 and NaN it is refused as `parameter` on `events`, with
 *    the share as its value, located to the placed action (`actor`, the law,
 *    its first instance), and the reason names the event.
 */
export async function test_motions_perform_event_share_refusal(): Promise<void> {
  const { state } = await standingPerformanceState();
  const performer: IAutoMovieMotionHumanPerformer = state.performers[0]!;
  function play(share: number): AutoMovieMotionHumanPerformance {
    const law: IAutoMovieMotionHumanActionLaw = {
      name: "eventShare",
      interrupts: {},
      plan(context) {
        return {
          duration: 1,
          events: [{ name: "turn", share }],
          contacts: [],
          posture: () => context.entry.posture,
        };
      },
    };
    return new AutoMovieMotionHumanPerformance({
      seed: "event-share-refusal",
      performers: [performer],
      laws: [law],
      composition: {
        type: "intent",
        intent: { subject: performer.subject, capability: law.name },
      },
    });
  }

  // 1. Within the action.
  TestValidator.predicate(
    "an event within its action is placed",
    [0, 0.5, 1].every(
      (share: number): boolean => play(share).duration >= 1 - 1e-9,
    ),
  );

  // 2. Outside it.
  for (const share of [1.5, -0.25, Number.NaN]) {
    let refused: AutoMovieMotionHumanRefusal | undefined;
    try {
      play(share);
    } catch (error) {
      if (!(error instanceof AutoMovieMotionHumanRefusal)) throw error;
      refused = error;
    }
    TestValidator.predicate(
      `an event at share ${share} is refused on events, naming it and its action`,
      refused !== undefined &&
        refused.kind === "parameter" &&
        refused.axis === "events" &&
        Object.is(refused.value, share) &&
        refused.performer === performer.subject &&
        refused.act === "eventShare" &&
        refused.instance === 1 &&
        refused.reason.includes('"turn"'),
    );
  }
}
