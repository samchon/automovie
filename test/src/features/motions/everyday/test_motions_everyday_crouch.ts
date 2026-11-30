import type {
  IAutoMovieMotionEvent,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanCrouch,
} from "@automovie/interface";
import { AutoMovieMotionHumanRefusal } from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { crouch } from "../../../../../packages/motions/src/everyday/internal/crouch";
import { humanFixtureBody } from "../../internal/fixtures/humanFixtureBody";
import { motionActionContext } from "../../internal/motionActionContext";
import { nclose } from "../../internal/nclose";

/**
 * The crouch law descends, holds and rises, its knee crouch planned by
 * `AutoMovieMotionHumanTrunk.crouch`, and restates the owner's knee-depth
 * refusal on its own `heels` axis: a full squat raises the heels unless the
 * author keeps them flat, and kept flat it is refused with `up` as the heels
 * that work.
 *
 * Scenarios, on a standing performer:
 *
 * 1. A partial crouch with the default one-second hold names `descend`,
 *    `lowest` and `ascend` in order, holds `lowest` to `ascend` for 1 s, and
 *    rises as long as it descended.
 * 2. A full crouch with the default heels is admitted.
 * 3. A full crouch with the heels flat is refused on `heels`, with `up` the
 *    feasible heels and the owner's hip-range measurement kept in the reason.
 * 4. A negative hold is refused on `hold`.
 * 5. A balance kept by the hips is refused on `balance.by`.
 *
 * @evidence contracts/development/common.md#meaningful-documentation The scenarios name the three events, the hold, the default heels and each refusal axis.
 * @evidence contracts/development/testing.md#behavioral-verification Plans the crouch law at each depth and reads the plan's events and duration; calls each refusal path through the law.
 * @evidence contracts/development/testing.md#independent-expectations The hold is the authored second; the rise mirrors the descent by the law's statement; a full squat's thigh with flat heels passes the hip's flexion range, so only raised heels admit it.
 */
export async function test_motions_everyday_crouch(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  function plan(params: IAutoMovieMotionHumanCrouch.IParams): IAutoMovieMotionHumanActionPlan {
    return crouch.plan(motionActionContext(body, params, { seed: "crouch" }));
  }
  function seconds(planned: IAutoMovieMotionHumanActionPlan, name: string): number {
    const event: IAutoMovieMotionEvent | undefined = planned.events.find(
      (e: IAutoMovieMotionEvent): boolean => e.name === name,
    );
    return event === undefined ? NaN : event.share * planned.duration;
  }
  const partial: IAutoMovieMotionHumanActionPlan = plan({ depth: "partial" });
  const descend: number = seconds(partial, "descend");
  const lowest: number = seconds(partial, "lowest");
  const ascend: number = seconds(partial, "ascend");
  TestValidator.predicate(
    "a partial crouch descends, holds 1 s and rises as long as it descended",
    nclose(descend, 0) &&
      lowest > descend &&
      nclose(ascend - lowest, 1) &&
      nclose(partial.duration - ascend, lowest - descend),
  );
  TestValidator.predicate(
    "a full crouch with the default heels is admitted",
    plan({ depth: "full" }).duration > 0,
  );
  function refusal(make: () => unknown): AutoMovieMotionHumanRefusal | undefined {
    try {
      make();
    } catch (error: unknown) {
      if (error instanceof AutoMovieMotionHumanRefusal) return error;
    }
    return undefined;
  }
  const flat: AutoMovieMotionHumanRefusal | undefined = refusal(() =>
    plan({ depth: "full", heels: "flat" }),
  );
  TestValidator.predicate(
    `a full crouch with the heels flat is refused on heels (${flat?.axis})`,
    flat?.axis === "heels" &&
      flat.feasible?.kind === "alternatives" &&
      JSON.stringify(flat.feasible.values) === JSON.stringify(["up"]) &&
      flat.reason.includes("hip"),
  );
  TestValidator.equals(
    "a negative hold",
    refusal(() => plan({ hold: -1 }))?.axis,
    "hold",
  );
  TestValidator.equals(
    "a balance kept by the hips",
    refusal(() => plan({ balance: { by: "hips" } }))?.axis,
    "balance.by",
  );
}
