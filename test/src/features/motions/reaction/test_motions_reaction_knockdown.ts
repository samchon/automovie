import type {
  IAutoMovieMotionEvent,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanKnockdown,
} from "@automovie/interface";
import { AutoMovieMotionHumanRefusal } from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { knockdown } from "../../../../../packages/motions/src/reaction/internal/knockdown";
import { humanFixtureBody } from "../../internal/fixtures/humanFixtureBody";
import { motionActionContext } from "../../internal/motionActionContext";
import { nclose } from "../../internal/nclose";

/**
 * The knockdown law's physical timetable, its lying end and its refused hold.
 *
 * Scenarios, on a standing performer:
 *
 * 1. The seat lands near 0.45 s (`seated` and `stroke`) and the back about
 *    0.65 s later (`down` and `relax`), within the drawn scatter; the hold
 *    adds its seconds after, one by default.
 * 2. The plan ends lying, with its physical window over the fall; another
 *    seed draws another fall.
 * 3. A negative hold is refused on `hold`.
 *
 * @evidence contracts/development/common.md#meaningful-documentation The scenarios name the two landings, their aliases, the holds, the end base and the refusal.
 * @evidence contracts/development/testing.md#behavioral-verification Plans the knockdown law through its public plan and reads events, duration, base, physical window and refusal.
 * @evidence contracts/development/testing.md#independent-expectations The landings are the law's nominal 0.45 s and 0.65 s within three spreads of their scatter, and each duration adds the authored hold.
 */
export async function test_motions_reaction_knockdown(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  function plan(
    params: IAutoMovieMotionHumanKnockdown.IParams,
    seed: string = "knockdown",
  ): IAutoMovieMotionHumanActionPlan {
    return knockdown.plan(motionActionContext(body, params, { seed }));
  }
  function seconds(planned: IAutoMovieMotionHumanActionPlan, name: string): number {
    const event: IAutoMovieMotionEvent | undefined = planned.events.find(
      (e: IAutoMovieMotionEvent): boolean => e.name === name,
    );
    return event === undefined ? NaN : event.share * planned.duration;
  }
  // The seat's time scatters 10 % and the roll's up to 15 %; a truncated
  // draw stays within three spreads.
  const held: IAutoMovieMotionHumanActionPlan = plan({ hold: 2 });
  const seated: number = seconds(held, "seated");
  const down: number = seconds(held, "down");
  TestValidator.predicate(
    "the seat, the back and the hold",
    Math.abs(seated - 0.45) <= 0.45 * 0.3 &&
      nclose(seconds(held, "stroke"), seated) &&
      Math.abs(down - seated - 0.65) <= 0.65 * 0.45 &&
      nclose(seconds(held, "relax"), down) &&
      nclose(held.duration, down + 2) &&
      nclose(plan({}).duration, down + 1),
  );
  TestValidator.predicate(
    "ends lying, physical over the fall",
    held.base?.kind === "lying" &&
      held.physicalWindow !== undefined &&
      held.physicalWindow !== null &&
      nclose(held.physicalWindow.from, 0) &&
      nclose(held.physicalWindow.to, down),
  );
  TestValidator.predicate(
    "another seed gives another valid fall",
    plan({}, "other").duration !== plan({}).duration,
  );
  function refusal(make: () => unknown): AutoMovieMotionHumanRefusal | undefined {
    try {
      make();
    } catch (error: unknown) {
      if (error instanceof AutoMovieMotionHumanRefusal) return error;
    }
    return undefined;
  }
  TestValidator.equals("a negative hold", refusal(() => plan({ hold: -1 }))?.axis, "hold");
}
