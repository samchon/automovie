import type {
  IAutoMovieMotionClock,
  IAutoMovieMotionEvent,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanSwim,
  IAutoMovieMotionHumanVariation,
} from "@automovie/interface";
import { AutoMovieMotionHumanSwim } from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { humanFixtureBody } from "../../internal/fixtures/humanFixtureBody";
import { motionActionContext } from "../../internal/motionActionContext";
import { nclose } from "../../internal/nclose";

/**
 * The `swim` law's stroke cues (`swim.strokes`): a crawl enters the right arm
 * each period, the left arm the lag later, and breathes midway through the
 * recovery after the 0.6 pull; a tread cycles each period.
 *
 * Scenarios:
 *
 * 1. Two crawl cycles of 1.4 s with a 0.3 lag: the right enters again at 1.4 s,
 *    the left first at 0.42 s, the first breath at 0.8 · 1.4 = 1.12 s, relaxed
 *    at 2.8 s.
 * 2. Three tread cycles of 1 s: the third at 2 s, ending at 3 s.
 * 3. Planning the crawl at the sequencing endpoints changes the left entry by the
 *    measured coordination index and preserves the other cues.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Defines per-cycle and per-hand crawl cues, breathing progress and tread clock.
 * @evidence contracts/development/testing.md#behavioral-verification Builds two crawl periods with a left-arm lag and three one-second tread cycles and reads their cues.
 * @evidence contracts/development/testing.md#independent-expectations At period 1.4, lag 0.3 gives 0.42 s and breathing share 0.8 gives 1.12 s. A third one-second tread cycle begins at 2 s.
 */
export async function test_motions_sport_swim_strokes(): Promise<void> {
  const swim: typeof AutoMovieMotionHumanSwim.swim =
    AutoMovieMotionHumanSwim.swim;
  const crawl: IAutoMovieMotionClock = swim.strokes(true, 2, 1.4, 0.3);
  TestValidator.predicate(
    "the crawl",
    swim.PULL === 0.6 &&
      nclose(crawl.at("entryRight2"), 1.4, 1e-12) &&
      nclose(crawl.at("entryLeft1"), 0.42, 1e-12) &&
      nclose(crawl.at("breath1"), 1.12, 1e-12) &&
      nclose(crawl.at("relax"), 2.8, 1e-12),
  );
  const tread: IAutoMovieMotionClock = swim.strokes(false, 3, 1, 0);
  TestValidator.predicate(
    "the tread",
    nclose(tread.at("cycle3"), 2, 1e-12) && nclose(tread.duration, 3, 1e-12),
  );

  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanSwim.IParams> =
    motionActionContext(body, { kind: "frontCrawl", count: 2, water: 0.8 });
  for (const [sequencing, index] of [
    [0, -0.0607],
    [1, -0.0176],
  ] as const) {
    const plan: IAutoMovieMotionHumanActionPlan = swim.plan({
      ...context,
      skill: { ...context.skill, axes: { ...context.skill.axes, sequencing } },
    });
    function second(name: string): number {
      return (
        plan.events.find(
          (event: IAutoMovieMotionEvent): boolean => event.name === name,
        )!.share * plan.duration
      );
    }
    TestValidator.predicate(
      "sequencing changes only the left-arm cue within the fixed cadence",
      nclose(plan.duration, 2.8, 1e-12) &&
        nclose(second("entryRight2"), 1.4, 1e-12) &&
        nclose(second("entryLeft1"), (0.465 - index) * 1.4, 1e-12) &&
        nclose(second("breath1"), 1.12, 1e-12) &&
        nclose(second("relax"), 2.8, 1e-12),
    );
    TestValidator.predicate(
      "the plan reports the measured coordination and carries no ground support",
      plan.contacts.length === 0 &&
        plan.variations?.some(
          (variation: IAutoMovieMotionHumanVariation.IUse): boolean =>
            variation.key === "swim.crawl.coordination" &&
            nclose(variation.value, index, 1e-12),
        ) === true,
    );
  }
}
