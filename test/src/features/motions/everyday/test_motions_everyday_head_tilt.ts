import type {
  IAutoMovieMotionEvent,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanBody,
} from "@automovie/interface";
import { AutoMovieMotionHumanRefusal } from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { headTilt } from "../../../../../packages/motions/src/everyday/internal/headTilt";
import { humanFixtureBody } from "../../internal/fixtures/humanFixtureBody";
import { motionActionContext } from "../../internal/motionActionContext";
import { nclose } from "../../internal/nclose";

/**
 * A head tilt times its phrase in thirds, 0.9 s when unstated: the roll rises
 * to its peak at `stroke`, a third in, holds, and returns from `relax`, two
 * thirds in, with the phrase's `ready` and `strokeStart` at the start; a phrase
 * shorter than 0.6 s and a roll beyond 20 degrees are refused.
 *
 * Scenarios, on a standing performer:
 *
 * 1. Unstated, the plan lasts 0.9 s, `stroke` falls at 0.3 s and `relax` and
 *    `strokeEnd` at 0.6 s, `ready` and `strokeStart` at 0.
 * 2. A 1.5 s phrase lasts 1.5 s, peaks at 0.5 s and returns from 1 s.
 * 3. A 0.5 s phrase is refused on `seconds`.
 * 4. A 25 degree roll is refused on `degrees`.
 *
 * @evidence contracts/development/common.md#meaningful-documentation A head tilt peaks one third into the phrase, returns after the second third, and refuses phrases below 0.6 seconds and rolls beyond 20 degrees.
 * @evidence contracts/development/testing.md#behavioral-verification Plans the head tilt law with its default, an authored duration, a too-short duration and a too-large roll, and reads the plan's duration and events.
 * @evidence contracts/development/testing.md#independent-expectations Duration divided into thirds gives the event times directly. The 0.6-second and 20-degree boundaries supply the distinct refusals.
 */
export async function test_motions_everyday_head_tilt(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  function seconds(
    plan: IAutoMovieMotionHumanActionPlan,
    name: string,
  ): number {
    const event: IAutoMovieMotionEvent | undefined = plan.events.find(
      (e: IAutoMovieMotionEvent): boolean => e.name === name,
    );
    return event === undefined ? NaN : event.share * plan.duration;
  }
  for (const [duration, expected] of [
    [undefined, 0.9],
    [1.5, 1.5],
  ] as const) {
    const plan: IAutoMovieMotionHumanActionPlan = headTilt.plan(
      motionActionContext(body, {
        degrees: 10,
        ...(duration === undefined ? {} : { duration }),
      }),
    );
    TestValidator.predicate(
      `the ${expected} s phrase in thirds`,
      nclose(plan.duration, expected) &&
        nclose(seconds(plan, "ready"), 0) &&
        nclose(seconds(plan, "strokeStart"), 0) &&
        nclose(seconds(plan, "stroke"), expected / 3) &&
        nclose(seconds(plan, "strokeEnd"), (2 * expected) / 3) &&
        nclose(seconds(plan, "relax"), (2 * expected) / 3),
    );
  }
  function refused(params: { degrees: number; duration?: number }): string | undefined {
    try {
      headTilt.plan(motionActionContext(body, params));
    } catch (error: unknown) {
      if (error instanceof AutoMovieMotionHumanRefusal) return error.axis;
    }
    return undefined;
  }
  TestValidator.equals("too short", refused({ degrees: 10, duration: 0.5 }), "seconds");
  TestValidator.equals("too far", refused({ degrees: 25 }), "degrees");
}
