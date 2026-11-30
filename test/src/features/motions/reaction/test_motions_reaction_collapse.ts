import type {
  IAutoMovieMotionEvent,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanCollapse,
} from "@automovie/interface";
import { AutoMovieMotionHumanRefusal } from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { collapse } from "../../../../../packages/motions/src/reaction/internal/collapse";
import { humanFixtureBody } from "../../internal/fixtures/humanFixtureBody";
import { motionActionContext } from "../../internal/motionActionContext";
import { nclose } from "../../internal/nclose";

/**
 * The collapse law's timetable from the sag through the hold on the floor, the
 * base it ends on per direction, and its refused times.
 *
 * Scenarios, on a standing performer:
 *
 * 1. A 0.3 s sag gives way at 0.3 s, puts the knees down near 0.75 s and the
 *    body down about 0.65 s later, within the drawn scatter; the default hold
 *    adds one second. Another seed draws another collapse.
 * 2. A forward, a sideways and a backward collapse end lying; an in-place one
 *    does not.
 * 3. A negative sag and a negative hold are refused on their own axes.
 *
 * @evidence contracts/development/common.md#meaningful-documentation The scenarios name the sag, both landings, the default hold, the end bases and the rejected times.
 * @evidence contracts/development/testing.md#behavioral-verification Plans the collapse law through its public plan and reads its events, duration, end base and refusals.
 * @evidence contracts/development/testing.md#independent-expectations The cue times add the law's nominal 0.45 s and 0.65 s, within three spreads of their scatter, to the sag, and the default hold adds one second.
 */
export async function test_motions_reaction_collapse(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  function plan(
    params: IAutoMovieMotionHumanCollapse.IParams,
    seed: string = "collapse",
  ): IAutoMovieMotionHumanActionPlan {
    return collapse.plan(motionActionContext(body, params, { seed }));
  }
  function seconds(planned: IAutoMovieMotionHumanActionPlan, name: string): number {
    const event: IAutoMovieMotionEvent | undefined = planned.events.find(
      (e: IAutoMovieMotionEvent): boolean => e.name === name,
    );
    return event === undefined ? NaN : event.share * planned.duration;
  }
  // The landing scatters up to 12 % about its nominal 0.45 s and the time to
  // lying about its nominal 0.65 s; a truncated draw stays within three
  // spreads. The authored sag and hold keep their seconds.
  const sagged: IAutoMovieMotionHumanActionPlan = plan({ sag: 0.3 });
  const knees: number = seconds(sagged, "knees");
  const down: number = seconds(sagged, "down");
  TestValidator.predicate(
    "the sag, the knees and the floor",
    nclose(seconds(sagged, "sag"), 0.3) &&
      Math.abs(knees - 0.75) <= 0.45 * 0.36 &&
      Math.abs(down - knees - 0.65) <= 0.65 * 0.36 &&
      nclose(sagged.duration, down + 1),
  );
  TestValidator.predicate(
    "another seed gives another valid collapse",
    plan({ sag: 0.3 }, "other").duration !== sagged.duration,
  );
  for (const direction of ["forward", "sideways", "backward"] as const)
    TestValidator.equals(
      `a ${direction} collapse ends lying`,
      plan({ direction }).base?.kind,
      "lying",
    );
  TestValidator.predicate(
    "an in-place collapse stays on the knees",
    plan({ direction: "inPlace" }).base?.kind !== "lying",
  );
  function refusal(make: () => unknown): AutoMovieMotionHumanRefusal | undefined {
    try {
      make();
    } catch (error: unknown) {
      if (error instanceof AutoMovieMotionHumanRefusal) return error;
    }
    return undefined;
  }
  TestValidator.equals("a negative sag", refusal(() => plan({ sag: -0.1 }))?.axis, "sag");
  TestValidator.equals("a negative hold", refusal(() => plan({ hold: -1 }))?.axis, "hold");
}
