import type {
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanKnee,
  IAutoMovieMotionTarget,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanRefusal,
  AutoMovieMotionHumanStrike,
  AutoMovieMotionHumanVariation,
} from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { STRIKING_RANGES } from "../../../../../packages/motions/src/striking/internal/STRIKING_RANGES";
import { humanFixtureBody } from "../../internal/fixtures/humanFixtureBody";
import { motionActionContext } from "../../internal/motionActionContext";
import { nclose } from "../../internal/nclose";

/**
 * The authored knee strike rises through the round kick's chamber only.
 *
 * Scenarios, on the standing body kneeing a point 0.35 m ahead at 0.9 m:
 *
 * 1. The knee lands at the chamber's share of the round kick's delivery ((0.074 +
 *    0.14 × 1.02) / (0.074 + 0.25 × 1.02) of `STRIKING_RANGES.kickDelivery`,
 *    Gavagan and Sayers 2017) and recoils over `kickRecoil`; `impact` is the
 *    plan's contact.
 * 2. A knee at nothing is refused on `at`.
 * 3. Two seeds draw two different contacts, each within the cited range's chamber
 *    share widened by two spreads, and refuse alike.
 * 4. The same parameters give the same postures.
 * 5. Choosing the other leg switches the support window to the other foot.
 *
 * @evidence contracts/development/common.md#meaningful-documentation The scenarios name the contact, the recoil, the refusal and the seeds.
 * @evidence contracts/development/testing.md#behavioral-verification Plans the knee law on a synthetic context and reads its events, duration and postures.
 * @evidence contracts/development/testing.md#independent-expectations The expected seconds are the cited ranges read through the public Variation owner times the cited chamber share.
 */
export async function test_motions_striking_knee(): Promise<void> {
  const { knee } = AutoMovieMotionHumanStrike;
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const at: IAutoMovieMotionTarget = {
    kind: "point",
    frame: "world",
    at: { x: 0, y: 0.9, z: 0.35 },
  };
  const params: IAutoMovieMotionHumanKnee.IParams = { at };
  const chamber: number = (0.074 + 0.14 * 1.02) / (0.074 + 0.25 * 1.02);
  const impact = (plan: IAutoMovieMotionHumanActionPlan): number =>
    plan.events.find((e) => e.name === "impact")!.share * plan.duration;
  const delivery: number = AutoMovieMotionHumanVariation.quantity(
    motionActionContext(body, params),
    {
      range: STRIKING_RANGES.kickDelivery,
    },
  ).value;
  const recoil: number = AutoMovieMotionHumanVariation.quantity(
    motionActionContext(body, params),
    {
      range: STRIKING_RANGES.kickRecoil,
    },
  ).value;
  const plan: IAutoMovieMotionHumanActionPlan = knee.plan(
    motionActionContext(body, params),
  );
  // Sums of a few binary64 seconds: 1e-9 s.
  TestValidator.predicate(
    "the knee lands at the chamber and recoils over the kick's recoil",
    nclose(impact(plan), chamber * delivery, 1e-9) &&
      nclose(plan.duration, chamber * delivery + recoil, 1e-9) &&
      plan.contact === "impact",
  );
  const refused = (task: () => unknown): boolean => {
    try {
      task();
      return false;
    } catch (error) {
      return (
        error instanceof AutoMovieMotionHumanRefusal &&
        error.kind === "parameter" &&
        error.axis === "at"
      );
    }
  };
  TestValidator.predicate(
    "a knee at nothing is refused",
    refused(() =>
      knee.plan(motionActionContext(body, { at: { kind: "none" } })),
    ),
  );
  const range = STRIKING_RANGES.kickDelivery;
  const [a, b] = ["first", "second"].map((seed: string): number =>
    impact(knee.plan(motionActionContext(body, params, { seed }))),
  );
  TestValidator.predicate(
    "two seeds draw two valid contacts, and refuse alike",
    [a!, b!].every(
      (t: number): boolean =>
        t >= chamber * range.elite * (1 - 2 * range.scatter[0]) &&
        t <= chamber * range.novice * (1 + 2 * range.scatter[0]),
    ) &&
      a !== b &&
      ["first", "second"].every((seed: string): boolean =>
        refused(() =>
          knee.plan(
            motionActionContext(body, { at: { kind: "none" } }, { seed }),
          ),
        ),
      ),
  );
  const again: IAutoMovieMotionHumanActionPlan = knee.plan(
    motionActionContext(body, params),
  );
  TestValidator.predicate(
    "the same parameters give the same postures",
    [0, impact(plan), plan.duration].every(
      (seconds: number): boolean =>
        JSON.stringify(plan.posture(seconds)) ===
        JSON.stringify(again.posture(seconds)),
    ),
  );

  const lead: IAutoMovieMotionHumanActionPlan = knee.plan(
    motionActionContext(body, { ...params, leg: "lead" }),
  );
  for (const [action, foot] of [
    [plan, "leftFoot"],
    [lead, "rightFoot"],
  ] as const) {
    const at: number = impact(action) / action.duration;
    const bearing = action.contacts.filter(
      (window) => window.from <= at && window.to > at,
    );
    TestValidator.predicate(
      `the ${foot} bears continuously on its ball while the other leg moves`,
      bearing.length === 1 &&
        bearing[0]!.part === foot &&
        bearing[0]!.socket === "ball" &&
        bearing[0]!.support.kind === "ground" &&
        bearing[0]!.from === 0 &&
        bearing[0]!.to === 1,
    );
  }
}
