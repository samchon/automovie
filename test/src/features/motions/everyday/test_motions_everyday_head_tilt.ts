import type {
  IAutoMovieMotionEvent,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanHeadTilt,
  IAutoMovieQuaternion,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanFrame,
  AutoMovieMotionHumanHandToBody,
  AutoMovieMotionHumanRefusal,
} from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { humanFixtureBody } from "../../internal/fixtures/humanFixtureBody";
import { motionActionContext } from "../../internal/motionActionContext";
import { nclose } from "../../internal/nclose";
import { qclose } from "../../internal/qclose";

/**
 * A head tilt keeps its authored roll and ramps when its dwell varies.
 *
 * Scenarios:
 *
 * 1. The default 0.9 s phrase and a 1.5 s phrase with an active manner fall in
 *    thirds, with `ready` and `strokeStart` at the start.
 * 2. A 0.5 s phrase is refused on `seconds`, a 25 degree roll on `degrees`.
 * 3. A new seed changes the unfixed dwell. Repeating the seed preserves the clock
 *    and samples. Only the dwell moves, keeping the planted feet.
 * 4. Higher timing consistency narrows the contribution from the same draw. Zero
 *    variation keeps the nominal duration.
 *
 * @evidence contracts/development/common.md#meaningful-documentation The cases name the clock, refusals and seeded dwell.
 * @evidence contracts/development/testing.md#behavioral-verification Uses the public head tilt law with one prepared posture to read the clock, contacts and displayed head rotation.
 * @evidence contracts/development/testing.md#independent-expectations The original thirds and parameter limits give clock and refusal expectations. For one draw the shared timing bounds limit the novice dwell's offset to 14 percent and scale the elite offset by 5/14.
 */
export async function test_motions_everyday_head_tilt(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const entry = motionActionContext(body, { degrees: 10 }, { seed: "a" });
  const alternate = motionActionContext(body, entry.params, {
    seed: "b",
    posture: entry.entry.posture,
    pose: entry.entry.pose,
  });
  const manner = { variation: 1, consistency: 0 };
  function plan(
    overrides: Partial<IAutoMovieMotionHumanHeadTilt> = {},
    context: typeof entry = entry,
  ): IAutoMovieMotionHumanActionPlan {
    return AutoMovieMotionHumanHandToBody.headTilt.plan({
      ...context,
      params: { ...context.params, ...overrides },
    });
  }
  function seconds(
    prepared: IAutoMovieMotionHumanActionPlan,
    name: string,
  ): number {
    const event: IAutoMovieMotionEvent | undefined = prepared.events.find(
      (e: IAutoMovieMotionEvent): boolean => e.name === name,
    );
    return event === undefined ? NaN : event.share * prepared.duration;
  }
  function refused(
    overrides: Partial<IAutoMovieMotionHumanHeadTilt>,
  ): string | undefined {
    try {
      plan(overrides);
    } catch (error: unknown) {
      if (error instanceof AutoMovieMotionHumanRefusal) return error.axis;
    }
    return undefined;
  }
  function rotation(
    prepared: IAutoMovieMotionHumanActionPlan,
    t: number,
  ): IAutoMovieQuaternion {
    return AutoMovieMotionHumanFrame.at(entry, {
      target: { type: "link", link: "head" },
      seconds: t,
      before: prepared.posture,
    }).rotation;
  }

  const baseline: IAutoMovieMotionHumanActionPlan = plan();
  for (const [prepared, expected] of [
    [baseline, 0.9],
    [plan({ duration: 1.5, manner }), 1.5],
  ] as const)
    TestValidator.predicate(
      `the ${expected} s phrase in thirds`,
      nclose(prepared.duration, expected) &&
        nclose(seconds(prepared, "ready"), 0) &&
        nclose(seconds(prepared, "strokeStart"), 0) &&
        nclose(seconds(prepared, "stroke"), expected / 3) &&
        nclose(seconds(prepared, "strokeEnd"), (2 * expected) / 3) &&
        nclose(seconds(prepared, "relax"), (2 * expected) / 3),
    );

  TestValidator.equals("too short", refused({ duration: 0.5 }), "seconds");
  TestValidator.equals("too far", refused({ degrees: 25 }), "degrees");

  const first: IAutoMovieMotionHumanActionPlan = plan({ manner });
  const replay: IAutoMovieMotionHumanActionPlan = plan({ manner });
  const second: IAutoMovieMotionHumanActionPlan = plan({ manner }, alternate);
  const elite: IAutoMovieMotionHumanActionPlan = plan({
    manner: { ...manner, consistency: 1 },
  });
  TestValidator.predicate(
    "seed and timing consistency shape the unfixed dwell",
    !nclose(first.duration, second.duration) &&
      nclose(first.duration, replay.duration) &&
      Math.abs(first.duration - 0.9) <= 0.3 * 0.14 &&
      nclose(elite.duration - 0.9, (first.duration - 0.9) * (5 / 14)) &&
      nclose(plan({ manner: { variation: 0 } }).duration, 0.9),
  );
  TestValidator.predicate(
    "the varied hold keeps the ramps, the roll and both plants",
    nclose(seconds(first, "stroke"), 0.3) &&
      nclose(first.duration - seconds(first, "relax"), 0.3) &&
      qclose(rotation(first, 0.3), rotation(baseline, 0.3)) &&
      qclose(rotation(first, first.duration), rotation(baseline, 0)) &&
      (["leftFoot", "rightFoot"] as const).every((foot): boolean =>
        first.contacts.some(
          (contact): boolean =>
            contact.part === foot &&
            contact.kind === "plant" &&
            nclose(contact.from, 0) &&
            nclose(contact.to, 1),
        ),
      ),
  );
  const early: IAutoMovieQuaternion = rotation(first, 0.15);
  const late: IAutoMovieQuaternion = rotation(first, first.duration - 0.15);
  TestValidator.predicate(
    "repeated seeded plans give the same poses in reverse order",
    qclose(rotation(replay, replay.duration - 0.15), late) &&
      qclose(rotation(replay, 0.15), early),
  );
}
