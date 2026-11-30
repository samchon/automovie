import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPunch,
  IAutoMovieMotionTarget,
} from "@automovie/interface";
import { AutoMovieMotionHumanRefusal } from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { AutoMovieMotionHumanVariation } from "../../../../../packages/motions/src/authoring/AutoMovieMotionHumanVariation";
import { STRIKING_RANGES } from "../../../../../packages/motions/src/striking/internal/STRIKING_RANGES";
import { punch } from "../../../../../packages/motions/src/striking/internal/punch";
import { humanFixtureBody } from "../../internal/fixtures/humanFixtureBody";
import { motionActionContext } from "../../internal/motionActionContext";
import { nclose } from "../../internal/nclose";

/**
 * The authored punch times its delivery and its return from its cited ranges
 * and names its contact.
 *
 * Scenarios, on the standing body (its lead the left, its rear the right)
 * punching a point 0.4 m ahead at 1.4 m, within the rear arm's reach:
 *
 * 1. A rear straight reaches its `impact` at the lone delivery read at the
 *    performer's skill (`STRIKING_RANGES.punchDelivery`), its way to the
 *    target being the rear hand's own, and returns over the recovery
 *    (`punchRecovery`); `impact` is the plan's contact.
 * 2. A feint shows `shown` at its instant and keeps the same timing.
 * 3. A feint share outside (0, 1) is refused on `feint`.
 * 4. Two seeds draw two different deliveries, each within the cited range
 *    widened by two spreads, and refuse a bad feint alike.
 * 5. The same parameters give the same postures at the same seconds.
 *
 * @evidence contracts/development/common.md#meaningful-documentation The scenarios name the timing, the contact, the feint and the refusal.
 * @evidence contracts/development/testing.md#behavioral-verification Plans the punch law on a synthetic context and reads its events, duration and postures.
 * @evidence contracts/development/testing.md#independent-expectations The expected seconds are the cited ranges read through the public Variation owner.
 */
export async function test_motions_striking_punch(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const at: IAutoMovieMotionTarget = {
    kind: "point",
    frame: "world",
    at: { x: 0, y: 1.4, z: 0.4 },
  };
  function context(
    params: IAutoMovieMotionHumanPunch.IParams,
  ): IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanPunch.IParams> {
    return motionActionContext(body, params);
  }
  const params: IAutoMovieMotionHumanPunch.IParams = {
    technique: "straight",
    hand: "rear",
    at,
  };
  const plan: IAutoMovieMotionHumanActionPlan = punch.plan(context(params));
  const delivery: number = AutoMovieMotionHumanVariation.quantity(context(params), {
    range: STRIKING_RANGES.punchDelivery,
  }).value;
  const recovery: number = AutoMovieMotionHumanVariation.quantity(context(params), {
    range: STRIKING_RANGES.punchRecovery,
  }).value;
  const impact: number =
    plan.events.find((event) => event.name === "impact")!.share * plan.duration;
  // Sums of a few binary64 seconds: 1e-9 s.
  TestValidator.predicate(
    "a rear straight lands at the lone delivery and returns over the recovery",
    nclose(impact, delivery, 1e-9) &&
      nclose(plan.duration, delivery + recovery, 1e-9) &&
      plan.contact === "impact",
  );

  const feint: IAutoMovieMotionHumanActionPlan = punch.plan(context({ ...params, feint: 0.5 }));
  TestValidator.predicate(
    "a feint shows its share at the same instant",
    feint.events.some((event) => event.name === "shown") &&
      nclose(feint.duration, plan.duration, 1e-9),
  );

  TestValidator.predicate(
    "a feint share outside (0, 1) is refused",
    (() => {
      try {
        punch.plan(context({ ...params, feint: 1.2 }));
        return false;
      } catch (error) {
        return (
          error instanceof AutoMovieMotionHumanRefusal &&
          error.kind === "parameter" &&
          error.axis === "feint"
        );
      }
    })(),
  );

  // Two seeds: each delivery a valid draw (within two spreads of the cited
  // range's ends, the draw's truncation), the two different, and the same
  // refusal for both.
  const seeded = (seed: string): IAutoMovieMotionHumanActionPlan =>
    punch.plan(motionActionContext(body, params, { seed }));
  const impactOf = (p: IAutoMovieMotionHumanActionPlan): number =>
    p.events.find((event) => event.name === "impact")!.share * p.duration;
  const range = STRIKING_RANGES.punchDelivery;
  const [a, b] = [impactOf(seeded("first")), impactOf(seeded("second"))];
  TestValidator.predicate(
    "two seeds draw two valid deliveries, and refuse alike",
    [a, b].every(
      (t: number): boolean =>
        t >= range.elite * (1 - 2 * range.scatter[0]) && t <= range.novice * (1 + 2 * range.scatter[0]),
    ) &&
      a !== b &&
      ["first", "second"].every((seed: string): boolean => {
        try {
          punch.plan(motionActionContext(body, { ...params, feint: 1.2 }, { seed }));
          return false;
        } catch (error) {
          return error instanceof AutoMovieMotionHumanRefusal && error.axis === "feint";
        }
      }),
  );

  const again: IAutoMovieMotionHumanActionPlan = punch.plan(context(params));
  TestValidator.predicate(
    "the same parameters give the same postures",
    [0, impact / 2, impact, plan.duration].every(
      (seconds: number): boolean =>
        JSON.stringify(plan.posture(seconds)) === JSON.stringify(again.posture(seconds)),
    ),
  );
}
