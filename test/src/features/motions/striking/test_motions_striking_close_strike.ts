import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanCloseStrike,
  IAutoMovieMotionTarget,
} from "@automovie/interface";
import { AutoMovieMotionHumanRefusal } from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { AutoMovieMotionHumanVariation } from "../../../../../packages/motions/src/authoring/AutoMovieMotionHumanVariation";
import { STRIKING_RANGES } from "../../../../../packages/motions/src/striking/internal/STRIKING_RANGES";
import { closeStrike } from "../../../../../packages/motions/src/striking/internal/closeStrike";
import { humanFixtureBody } from "../../internal/fixtures/humanFixtureBody";
import { motionActionContext } from "../../internal/motionActionContext";
import { nclose } from "../../internal/nclose";

/**
 * The authored close strikes keep the punch's timing, a spin turns the body a
 * whole turn before the arm strikes, and a strike needs something to land on.
 *
 * Scenarios, on the standing body striking a point 0.35 m ahead at 1.4 m:
 *
 * 1. A horizontal elbow lands at the punch's delivery
 *    (`STRIKING_RANGES.punchDelivery`) and returns over its recovery
 *    (`punchRecovery`); `impact` is the plan's contact.
 * 2. A spinning backfist takes two deliveries to land, and by its contact the
 *    root has turned a whole turn about +Y on the lead foot.
 * 3. A strike at nothing (`none`) is refused on `at`; a feint share outside
 *    (0, 1) on `feint`.
 * 4. Two seeds draw two different deliveries, each within the cited range
 *    widened by two spreads, and refuse a bad feint alike.
 * 5. The same parameters give the same postures at the same seconds.
 *
 * @evidence contracts/development/common.md#meaningful-documentation The scenarios name the timing, the spin and the refusals.
 * @evidence contracts/development/testing.md#behavioral-verification Plans the close-strike law on a synthetic context and reads its events, duration and root heading.
 * @evidence contracts/development/testing.md#independent-expectations The expected seconds are the cited ranges read through the public Variation owner; the spin is a whole turn.
 */
export async function test_motions_striking_close_strike(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const at: IAutoMovieMotionTarget = {
    kind: "point",
    frame: "world",
    at: { x: 0, y: 1.4, z: 0.35 },
  };
  function context(
    params: IAutoMovieMotionHumanCloseStrike.IParams,
  ): IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanCloseStrike.IParams> {
    return motionActionContext(body, params);
  }
  const params: IAutoMovieMotionHumanCloseStrike.IParams = {
    technique: "horizontalElbow",
    arm: "rear",
    at,
  };
  const delivery: number = AutoMovieMotionHumanVariation.quantity(context(params), {
    range: STRIKING_RANGES.punchDelivery,
  }).value;
  const recovery: number = AutoMovieMotionHumanVariation.quantity(context(params), {
    range: STRIKING_RANGES.punchRecovery,
  }).value;
  function impact(plan: IAutoMovieMotionHumanActionPlan): number {
    return plan.events.find((event) => event.name === "impact")!.share * plan.duration;
  }
  const elbow: IAutoMovieMotionHumanActionPlan = closeStrike.plan(context(params));
  // Sums of a few binary64 seconds: 1e-9 s.
  TestValidator.predicate(
    "an elbow lands at the punch's delivery and returns over its recovery",
    nclose(impact(elbow), delivery, 1e-9) &&
      nclose(elbow.duration, delivery + recovery, 1e-9) &&
      elbow.contact === "impact",
  );

  const spin: IAutoMovieMotionHumanActionPlan = closeStrike.plan(
    context({ ...params, technique: "spinningBackfist" }),
  );
  const yaw: number = spin.posture(impact(spin)).yaw - spin.posture(0).yaw;
  TestValidator.predicate(
    "a spin lands after two deliveries, the root turned a whole turn",
    nclose(impact(spin), 2 * delivery, 1e-9) && nclose(Math.abs(yaw), 360, 1e-6),
  );

  const refused = (task: () => unknown, axis: string): boolean => {
    try {
      task();
      return false;
    } catch (error) {
      return (
        error instanceof AutoMovieMotionHumanRefusal &&
        error.kind === "parameter" &&
        error.axis === axis
      );
    }
  };
  TestValidator.predicate(
    "a strike at nothing and a feint out of range are refused",
    refused(() => closeStrike.plan(context({ ...params, at: { kind: "none" } })), "at") &&
      refused(() => closeStrike.plan(context({ ...params, feint: 0 })), "feint"),
  );

  // Two seeds: each delivery a valid draw (within two spreads of the cited
  // range's ends), the two different, and the same refusal for both.
  const range = STRIKING_RANGES.punchDelivery;
  const [a, b] = ["first", "second"].map((seed: string): number =>
    impact(closeStrike.plan(motionActionContext(body, params, { seed }))),
  );
  TestValidator.predicate(
    "two seeds draw two valid deliveries, and refuse alike",
    [a!, b!].every(
      (t: number): boolean =>
        t >= range.elite * (1 - 2 * range.scatter[0]) && t <= range.novice * (1 + 2 * range.scatter[0]),
    ) &&
      a !== b &&
      ["first", "second"].every((seed: string): boolean =>
        refused(() => closeStrike.plan(motionActionContext(body, { ...params, feint: 0 }, { seed })), "feint"),
      ),
  );

  const again: IAutoMovieMotionHumanActionPlan = closeStrike.plan(context(params));
  TestValidator.predicate(
    "the same parameters give the same postures",
    [0, impact(elbow), elbow.duration].every(
      (seconds: number): boolean =>
        JSON.stringify(elbow.posture(seconds)) === JSON.stringify(again.posture(seconds)),
    ),
  );
}
