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
 * 1. The seat lands at 0.45 s (`seated` and `stroke`) and the back at 1.1 s
 *    (`down` and `relax`); a 2 s hold ends at 3.1 s and the default at 2.1 s.
 * 2. The plan ends lying, with its physical window over the fall.
 * 3. A negative hold is refused on `hold`.
 *
 * @evidence contracts/development/common.md#meaningful-documentation The scenarios name the two landings, their aliases, the holds, the end base and the refusal.
 * @evidence contracts/development/testing.md#behavioral-verification Plans the knockdown law through its public plan and reads events, duration, base, physical window and refusal.
 * @evidence contracts/development/testing.md#independent-expectations The landings are the law's stated 0.45 s and 1.1 s and each duration adds the authored hold.
 */
export async function test_motions_reaction_knockdown(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  function plan(params: IAutoMovieMotionHumanKnockdown.IParams): IAutoMovieMotionHumanActionPlan {
    return knockdown.plan(motionActionContext(body, params, { seed: "knockdown" }));
  }
  function seconds(planned: IAutoMovieMotionHumanActionPlan, name: string): number {
    const event: IAutoMovieMotionEvent | undefined = planned.events.find(
      (e: IAutoMovieMotionEvent): boolean => e.name === name,
    );
    return event === undefined ? NaN : event.share * planned.duration;
  }
  const held: IAutoMovieMotionHumanActionPlan = plan({ hold: 2 });
  TestValidator.predicate(
    "the seat, the back and the hold",
    nclose(seconds(held, "seated"), 0.45) &&
      nclose(seconds(held, "stroke"), 0.45) &&
      nclose(seconds(held, "down"), 1.1) &&
      nclose(seconds(held, "relax"), 1.1) &&
      nclose(held.duration, 3.1) &&
      nclose(plan({}).duration, 2.1),
  );
  TestValidator.predicate(
    "ends lying, physical over the fall",
    held.base?.kind === "lying" &&
      held.physicalWindow !== undefined &&
      nclose(held.physicalWindow.from, 0) &&
      nclose(held.physicalWindow.to, 1.1),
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
