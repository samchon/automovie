import { AutoMovieArchetypeKettlebell } from "@automovie/archetypes";
import type {
  IAutoMovieMotionEvent,
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanRegrasp,
  IAutoMovieMotionHumanSegment,
  IAutoMovieMotionPropHold,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanChain,
  AutoMovieMotionHumanObject,
  AutoMovieMotionHumanPerformance,
  AutoMovieMotionHumanPrehension,
} from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { assertTakeClean } from "../../internal/assertTakeClean";
import { humanFixtureBody } from "../../internal/fixtures/humanFixtureBody";
import { motionHumanRefusal } from "../../internal/motionHumanRefusal";
import { nclose } from "../../internal/nclose";

/**
 * A kettlebell held in the right hand, turned in the hand about its handle,
 * through the public `regrasp` law.
 *
 * Scenarios, an m-average performer at the origin facing +Z with the bell in
 * the right hand from the film's start:
 *
 * 1. A quarter turn about the handle lasts 0.6 s and publishes
 *    `done` at its end.
 * 2. The right hand keeps the bell through the turn.
 * 3. A twist of no angle is refused on `angle`.
 * 4. A twist by the left hand, which holds nothing, is refused on `hand`.
 * 5. The quarter turn's take passes the take verdicts.
 */
export async function test_motions_handling_regrasp(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  function take(
    params: IAutoMovieMotionHumanRegrasp.IParams,
  ): AutoMovieMotionHumanPerformance {
    return new AutoMovieMotionHumanPerformance({
      seed: "regrasp",
      performers: [
        {
          subject: "a",
          body,
          at: { x: 0, y: 0, z: 0 },
          yaw: 0,
          proficiency: { type: "level", level: "trained" },
        },
      ],
      props: [
        {
          ...AutoMovieMotionHumanObject.prop(
            "bell",
            AutoMovieArchetypeKettlebell.create({}),
            { at: { x: -0.25, y: 0.1, z: 0 }, yaw: 0 },
          ),
          held: { subject: "a", side: "right", site: "grip" },
        },
      ],
      laws: [
        AutoMovieMotionHumanPrehension.regrasp as IAutoMovieMotionHumanActionLaw,
      ],
      composition: AutoMovieMotionHumanChain.subject("a").registered(
        "regrasp",
        params,
      ).node,
    });
  }
  const turned: AutoMovieMotionHumanPerformance = take({
    kind: "twist",
    prop: "bell",
    hand: "right",
    axis: "grip",
    angle: 90,
  });
  const segment: IAutoMovieMotionHumanSegment = turned
    .segments("a")
    .find(
      (candidate: IAutoMovieMotionHumanSegment): boolean =>
        candidate.name === "regrasp",
    )!;

  // 1. The timing.
  TestValidator.predicate(
    "a quarter turn lasts 0.6 s",
    nclose(segment.plan.duration, 0.6, 1e-9),
  );
  const done: IAutoMovieMotionEvent | undefined = segment.plan.events.find(
    (event: IAutoMovieMotionEvent): boolean => event.name === "done",
  );
  TestValidator.predicate(
    "the turn is done at its end",
    done !== undefined && nclose(done.share, 1, 1e-9),
  );

  // 2. The hold.
  TestValidator.predicate(
    "the right hand keeps the bell",
    (segment.plan.holds ?? []).some(
      (hold: IAutoMovieMotionPropHold): boolean =>
        hold.side === "right" && hold.prop === "bell",
    ),
  );

  // 3. No angle.
  TestValidator.predicate(
    "a twist of no angle is refused",
    motionHumanRefusal(
      () =>
        take({
          kind: "twist",
          prop: "bell",
          hand: "right",
          axis: "grip",
          angle: 0,
        }),
      { kind: "parameter", axis: "angle", act: "regrasp" },
    ),
  );

  // 4. An empty hand.
  TestValidator.predicate(
    "a twist by the empty hand is refused",
    motionHumanRefusal(
      () =>
        take({
          kind: "twist",
          prop: "bell",
          hand: "left",
          axis: "grip",
          angle: 90,
        }),
      { kind: "base", axis: "hand", act: "regrasp" },
    ),
  );

  // 5. The take.
  assertTakeClean("the quarter turn", turned);
}
