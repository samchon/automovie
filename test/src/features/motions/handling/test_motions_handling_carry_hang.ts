import { AutoMovieArchetypeKettlebell } from "@automovie/archetypes";
import type {
  IAutoMovieMotionEvent,
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanProp,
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
import { nclose } from "../../internal/nclose";
import { carryHang } from "../../../../../packages/motions/src/handling/internal/carryHang";

/**
 * A farmer's walk: a kettlebell in each hand from the film's start, carried
 * with the arms hanging over a walk, through the public `carryHang` law.
 *
 * Scenarios, an m-average performer at the origin facing +Z walking 3 m ahead
 * with a 3 s carry over the walk:
 *
 * 1. The carry publishes `settled` at `carryHang.SETTLE` seconds.
 * 2. Each hand keeps its kettlebell: the carry holds the left one in the left
 *    hand and the right one in the right from its start.
 * 3. The take passes the take verdicts.
 */
export async function test_motions_handling_carry_hang(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  function bell(subject: string, side: "left" | "right"): IAutoMovieMotionHumanProp {
    return {
      ...AutoMovieMotionHumanObject.prop(
        subject,
        AutoMovieArchetypeKettlebell.create({}),
        { at: { x: side === "left" ? 0.25 : -0.25, y: 0.1, z: 0 }, yaw: 0 },
      ),
      held: { subject: "a", side, site: "grip" },
    };
  }
  const take: AutoMovieMotionHumanPerformance =
    new AutoMovieMotionHumanPerformance({
      seed: "farmers-walk",
      performers: [
        {
          subject: "a",
          body,
          at: { x: 0, y: 0, z: 0 },
          yaw: 0,
          proficiency: { type: "level", level: "trained" },
        },
      ],
      props: [bell("leftBell", "left"), bell("rightBell", "right")],
      laws: [
        AutoMovieMotionHumanPrehension.carryHang as IAutoMovieMotionHumanActionLaw,
      ],
      composition: AutoMovieMotionHumanChain.subject("a")
        .walk({ to: { x: 0, y: 0, z: 3 } })
        .over((overlay) =>
          overlay.registered("carryHang", {
            left: "leftBell",
            right: "rightBell",
            duration: 3,
          }),
        ).node,
    });
  // The carry rides the walk: an overlay of the performer's.
  const carry: IAutoMovieMotionHumanSegment = take
    .overlays("a")
    .find(
      (segment: IAutoMovieMotionHumanSegment): boolean =>
        segment.name === "carryHang",
    )!;

  // 1. The settle.
  const settled: IAutoMovieMotionEvent | undefined = carry.plan.events.find(
    (event: IAutoMovieMotionEvent): boolean => event.name === "settled",
  );
  TestValidator.predicate(
    "the loads settle after the settle time",
    settled !== undefined &&
      nclose(
        settled.share * carry.plan.duration,
        carryHang.SETTLE,
        1e-9,
      ),
  );

  // 2. The holds.
  TestValidator.equals(
    "each hand keeps its kettlebell",
    (carry.plan.holds ?? [])
      .map((hold: IAutoMovieMotionPropHold) => `${hold.side}:${hold.prop}`)
      .sort((a: string, b: string): number => a.localeCompare(b)),
    ["left:leftBell", "right:rightBell"],
  );

  // 3. The take.
  assertTakeClean("the farmer's walk", take);
}
