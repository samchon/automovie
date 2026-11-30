import type {
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanStreetDance,
  IAutoMovieScheduleCue,
} from "@automovie/interface";
import { AutoMovieMotionHumanDance } from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { humanFixtureBody } from "../../internal/fixtures/humanFixtureBody";
import { motionActionContext } from "../../internal/motionActionContext";
import { nclose } from "../../internal/nclose";

/**
 * Keeps a held street groove on the exact score at the action boundary.
 *
 * Scenarios:
 *
 * 1. At the take's start, hold four uneven score beats and subdivide the second
 *    interval halfway to the third cue.
 * 2. At 2 s, admit the same score with its first cue rounded just before the
 *    action's start. The same local event times apply under either seed.
 * 3. A regularized lock uses the fitted half-second intervals. Free timing stays
 *    within the same range and replays its seeded offset.
 * 4. A moonwalk starting on a cue keeps that cue and establishes its foot
 *    positions before the first backslide.
 */
export async function test_motions_exercise_street_dance_score(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const beats: readonly number[] = [0, 0.4, 1.1, 1.5];
  const params: IAutoMovieMotionHumanStreetDance.IParams = {
    groove: "rock",
    count: beats.length,
    lock: { of: "score" },
  };
  const absolute: IAutoMovieMotionHumanActionPlan = plan(
    0,
    "locked-rhythm-a",
    0,
  );
  const shifted: IAutoMovieMotionHumanActionPlan = plan(
    2,
    "locked-rhythm-b",
    -5e-10,
  );
  for (const danced of [absolute, shifted]) {
    TestValidator.predicate(
      "the four supplied cues keep their own times",
      beats.every((seconds: number, i: number): boolean =>
        nclose(at(danced, `beat${i + 1}`), seconds, 1e-12),
      ),
    );
    TestValidator.predicate(
      "the offbeat divides its own cue interval",
      nclose(at(danced, "hit2"), 0.75, 1e-12),
    );
  }

  const regularized: IAutoMovieMotionHumanActionPlan = plan(
    2,
    "locked-rhythm-a",
    0,
    { ...params, lock: { of: "score", mode: "regularized" } },
  );
  const first: number = at(regularized, "beat1");
  TestValidator.predicate(
    "regularizing preserves the mean interval and stays inside the first cue's lag bound",
    first >= 0 &&
      first <= 0.02 &&
      nclose(at(regularized, "beat2") - first, 0.5, 1e-12),
  );
  const free: IAutoMovieMotionHumanStreetDance.IParams = {
    groove: "rock",
    count: beats.length,
  };
  const freeA: number = at(plan(0, "free-a", 0, free), "beat1");
  const freeB: number = at(plan(0, "free-b", 0, free), "beat1");
  TestValidator.predicate(
    "free timing draws one bounded and repeatable offset from each seed",
    Math.abs(freeA - 0.5) <= 0.02 &&
      Math.abs(freeB - 0.5) <= 0.02 &&
      nclose(freeA, at(plan(0, "free-a", 0, free), "beat1"), 1e-12) &&
      !nclose(freeA, freeB, 1e-12),
  );

  const moonwalk: IAutoMovieMotionHumanActionPlan = plan(
    0,
    "locked-rhythm-a",
    0,
    { ...params, groove: "moonwalk" },
  );
  const slide: number = at(moonwalk, "slide1");
  TestValidator.predicate(
    "the entry cue stays fixed while the first slide waits for the setup",
    at(moonwalk, "beat1") === 0 && slide > 0.2 && slide < 0.4,
  );

  function plan(
    start: number,
    seed: string,
    snap: number,
    given: IAutoMovieMotionHumanStreetDance.IParams = params,
  ): IAutoMovieMotionHumanActionPlan {
    return AutoMovieMotionHumanDance.streetDance.plan({
      ...motionActionContext(body, given, { start, seed }),
      cue: (): readonly IAutoMovieScheduleCue[] =>
        beats.map(
          (seconds: number, i: number): IAutoMovieScheduleCue => ({
            name: "beat",
            seconds: start + seconds + (i === 0 ? snap : 0),
          }),
        ),
    });
  }
}

/** Read the event's action seconds rather than its normalized share. */
function at(plan: IAutoMovieMotionHumanActionPlan, name: string): number {
  const event = plan.events.find((candidate) => candidate.name === name);
  if (event === undefined) throw new Error(`Missing event ${name}`);
  return event.share * plan.duration;
}
