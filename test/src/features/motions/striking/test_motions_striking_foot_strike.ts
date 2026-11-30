import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanFootStrike,
  IAutoMovieMotionTarget,
} from "@automovie/interface";
import { AutoMovieMotionHumanRefusal } from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { AutoMovieMotionHumanVariation } from "../../../../../packages/motions/src/authoring/AutoMovieMotionHumanVariation";
import { STRIKING_RANGES } from "../../../../../packages/motions/src/striking/internal/STRIKING_RANGES";
import { footStrike } from "../../../../../packages/motions/src/striking/internal/footStrike";
import { humanFixtureBody } from "../../internal/fixtures/humanFixtureBody";
import { motionActionContext } from "../../internal/motionActionContext";
import { nclose } from "../../internal/nclose";

/**
 * The authored foot strikes time their delivery from their cited ranges, turn
 * the body on the support ball as the technique asks, and fly a jump's
 * ballistic arc centred on the contact.
 *
 * Scenarios, on the standing body kicking a point 0.8 m ahead at 1.0 m with
 * the rear (right) leg:
 *
 * 1. A side kick lands at the side kick's execution
 *    (`STRIKING_RANGES.footSide`) and returns over the kick's recoil
 *    (`kickRecoil`); by its contact the root has turned a quarter turn
 *    toward the performer's left.
 * 2. A hook kick lands at the round kick's delivery (`kickDelivery`) and does
 *    not turn.
 * 3. A jumping hook kick's root stands, at the contact, the flight's apex
 *    above where it stood: a quarter of the leg (thigh plus shank), the
 *    ballistic apex v²/2g at half the flight.
 * 4. A strike at nothing (`none`) is refused on `at`.
 * 5. Two seeds draw two different executions, each within the cited range
 *    widened by two spreads, and refuse a strike at nothing alike.
 * 6. The same parameters give the same postures at the same seconds.
 *
 * @evidence contracts/development/common.md#meaningful-documentation The scenarios name the timing, the turn, the jump and the refusal.
 * @evidence contracts/development/testing.md#behavioral-verification Plans the foot-strike law on a synthetic context and reads its events, duration, root heading and height.
 * @evidence contracts/development/testing.md#independent-expectations The expected seconds are the cited ranges read through the public Variation owner; the turn is the technique's quarter turn; the rise is the ballistic apex.
 */
export async function test_motions_striking_foot_strike(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const at: IAutoMovieMotionTarget = {
    kind: "point",
    frame: "world",
    at: { x: 0, y: 1.0, z: 0.8 },
  };
  function context(
    params: IAutoMovieMotionHumanFootStrike.IParams,
  ): IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanFootStrike.IParams> {
    return motionActionContext(body, params);
  }
  function impact(plan: IAutoMovieMotionHumanActionPlan): number {
    return plan.events.find((event) => event.name === "impact")!.share * plan.duration;
  }
  const side: IAutoMovieMotionHumanFootStrike.IParams = { technique: "side", at, leg: "rear" };
  const read = (range: (typeof STRIKING_RANGES)[keyof typeof STRIKING_RANGES]): number =>
    AutoMovieMotionHumanVariation.quantity(context(side), { range }).value;
  const kicked: IAutoMovieMotionHumanActionPlan = footStrike.plan(context(side));
  // Sums of a few binary64 seconds: 1e-9 s; a heading summed from a
  // minimum-jerk share at its end: 1e-6 degrees.
  TestValidator.predicate(
    "a side kick lands at its execution, returns over the recoil and turns a quarter turn",
    nclose(impact(kicked), read(STRIKING_RANGES.footSide), 1e-9) &&
      nclose(kicked.duration, read(STRIKING_RANGES.footSide) + read(STRIKING_RANGES.kickRecoil), 1e-9) &&
      nclose(kicked.posture(impact(kicked)).yaw - kicked.posture(0).yaw, 90, 1e-6),
  );

  const hook: IAutoMovieMotionHumanActionPlan = footStrike.plan(context({ ...side, technique: "hook" }));
  TestValidator.predicate(
    "a hook kick lands at the round kick's delivery without turning",
    nclose(impact(hook), read(STRIKING_RANGES.kickDelivery), 1e-9) &&
      nclose(hook.posture(impact(hook)).yaw, hook.posture(0).yaw, 1e-9),
  );

  const jump: IAutoMovieMotionHumanActionPlan = footStrike.plan(
    context({ ...side, technique: "hook", jump: true }),
  );
  const apex: number = 0.25 * (body.measure.thigh + body.measure.shank);
  // The ballistic arc's apex in binary64: 1e-9 m.
  TestValidator.predicate(
    "a jump's root stands the apex above its take-off at the contact",
    nclose(jump.posture(impact(jump)).root.y - jump.posture(0).root.y, apex, 1e-9),
  );

  TestValidator.predicate(
    "a strike at nothing is refused",
    (() => {
      try {
        footStrike.plan(context({ ...side, at: { kind: "none" } }));
        return false;
      } catch (error) {
        return (
          error instanceof AutoMovieMotionHumanRefusal &&
          error.kind === "parameter" &&
          error.axis === "at"
        );
      }
    })(),
  );

  // Two seeds: each side kick's execution a valid draw (within two spreads of
  // the cited range's ends), the two different, and the same refusal for both.
  const range = STRIKING_RANGES.footSide;
  const [a, b] = ["first", "second"].map((seed: string): number =>
    impact(footStrike.plan(motionActionContext(body, side, { seed }))),
  );
  TestValidator.predicate(
    "two seeds draw two valid executions, and refuse alike",
    [a!, b!].every(
      (t: number): boolean =>
        t >= range.elite * (1 - 2 * range.scatter[0]) && t <= range.novice * (1 + 2 * range.scatter[0]),
    ) &&
      a !== b &&
      ["first", "second"].every((seed: string): boolean => {
        try {
          footStrike.plan(motionActionContext(body, { ...side, at: { kind: "none" } }, { seed }));
          return false;
        } catch (error) {
          return error instanceof AutoMovieMotionHumanRefusal && error.axis === "at";
        }
      }),
  );

  const again: IAutoMovieMotionHumanActionPlan = footStrike.plan(context(side));
  TestValidator.predicate(
    "the same parameters give the same postures",
    [0, impact(kicked), kicked.duration].every(
      (seconds: number): boolean =>
        JSON.stringify(kicked.posture(seconds)) === JSON.stringify(again.posture(seconds)),
    ),
  );
}
