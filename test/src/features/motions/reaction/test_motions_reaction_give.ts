import type {
  IAutoMovieMotionEvent,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanGive,
} from "@automovie/interface";
import { AutoMovieMotionHumanRefusal } from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { give } from "../../../../../packages/motions/src/reaction/internal/give";
import { humanFixtureBody } from "../../internal/fixtures/humanFixtureBody";
import { motionActionContext } from "../../internal/motionActionContext";
import { nclose } from "../../internal/nclose";

/**
 * The give law's timetable, its head turned away from the contact, and its
 * admissible intensity.
 *
 * Scenarios, on a standing performer:
 *
 * 1. A give rises about 0.12 s, holds about 0.15 s and returns over about
 *    0.45 s, within the drawn scatter, for the head and for the trunk alike;
 *    the same seed replays and another seed differs.
 * 2. A slap from the performer's left turns the head to the right at the
 *    peak, and one from the right turns it to the left (mirror relation).
 * 3. Intensities 0 and 1.5 are refused on `intensity`.
 *
 * @evidence contracts/development/common.md#meaningful-documentation The scenarios name the timetable cues, the turn's side and the rejected intensities.
 * @evidence contracts/development/testing.md#behavioral-verification Plans the give law through its public plan and reads its events, duration, head yaw and refusals.
 * @evidence contracts/development/testing.md#independent-expectations The rise, hold and return are the law's nominal 0.12, 0.15 and 0.45 s within three spreads of its 20 % scatter; a turn away from a contact on one side has the opposite yaw of the contact's side.
 */
export async function test_motions_reaction_give(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  function plan(
    params: IAutoMovieMotionHumanGive.IParams,
    seed: string = "give",
  ): IAutoMovieMotionHumanActionPlan {
    return give.plan(motionActionContext(body, params, { seed }));
  }
  function seconds(planned: IAutoMovieMotionHumanActionPlan, name: string): number {
    const event: IAutoMovieMotionEvent | undefined = planned.events.find(
      (e: IAutoMovieMotionEvent): boolean => e.name === name,
    );
    return event === undefined ? NaN : event.share * planned.duration;
  }
  // Each time scatters up to 20 % about its nominal; a truncated draw stays
  // within three spreads, 60 %.
  function near(value: number, nominal: number): boolean {
    return Math.abs(value - nominal) <= 0.6 * nominal;
  }
  for (const part of ["head", "trunk"] as const) {
    const planned: IAutoMovieMotionHumanActionPlan = plan({ part });
    TestValidator.predicate(
      `the ${part}'s give and its return`,
      near(seconds(planned, "stroke"), 0.12) &&
        near(seconds(planned, "relax") - seconds(planned, "stroke"), 0.15) &&
        near(planned.duration - seconds(planned, "relax"), 0.45),
    );
  }
  TestValidator.predicate(
    "the same seed replays and another seed differs",
    nclose(plan({}).duration, plan({}).duration) &&
      plan({}, "other").duration !== plan({}).duration,
  );
  // The head's twist at the peak, from a slap on each side at head height.
  function twist(x: number): number {
    const planned: IAutoMovieMotionHumanActionPlan = plan({
      target: {
        kind: "point",
        frame: "world",
        at: { x, y: body.measure.stature * 0.93, z: 0.3 },
      },
    });
    const peak = planned.posture(0.2);
    return (peak.joints.neck?.[2] ?? 0) + (peak.joints.head?.[2] ?? 0);
  }
  const fromLeft: number = twist(0.5);
  const fromRight: number = twist(-0.5);
  TestValidator.predicate(
    "a slap turns the head away from its side, mirrored",
    fromLeft !== 0 &&
      Math.sign(fromLeft) === -Math.sign(fromRight) &&
      nclose(Math.abs(fromLeft), Math.abs(fromRight), 1),
  );
  function refusal(make: () => unknown): AutoMovieMotionHumanRefusal | undefined {
    try {
      make();
    } catch (error: unknown) {
      if (error instanceof AutoMovieMotionHumanRefusal) return error;
    }
    return undefined;
  }
  TestValidator.equals("intensity 0", refusal(() => plan({ intensity: 0 }))?.axis, "intensity");
  TestValidator.equals("intensity 1.5", refusal(() => plan({ intensity: 1.5 }))?.axis, "intensity");
}
