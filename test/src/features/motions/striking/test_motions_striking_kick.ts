import type {
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanKick,
  IAutoMovieMotionHumanReach,
  IAutoMovieMotionTarget,
  IAutoMovieVector3,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanFrame,
  AutoMovieMotionHumanReach,
  AutoMovieMotionHumanRefusal,
  AutoMovieMotionHumanStrike,
  AutoMovieMotionHumanVariation,
} from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { STRIKING_RANGES } from "../../../../../packages/motions/src/striking/internal/STRIKING_RANGES";
import { humanFixtureBody } from "../../internal/fixtures/humanFixtureBody";
import { motionActionContext } from "../../internal/motionActionContext";
import { nclose } from "../../internal/nclose";
import { syntheticHumanPlan } from "../../internal/synthetic/syntheticHumanPlan";
import { vclose } from "../../internal/vclose";

/**
 * The authored kick times its chamber, contact and recoil from the round kick's
 * cited phases.
 *
 * Scenarios, on the standing body kicking a point 0.8 m ahead at 1.0 m:
 *
 * 1. A round kick reaches its `chamber` at the preparation and chamber's share of
 *    the delivery ((0.074 + 0.14 × 1.02) / (0.074 + 0.25 × 1.02), Gavagan and
 *    Sayers 2017), lands at the delivery (`STRIKING_RANGES.kickDelivery`) and
 *    recoils over `kickRecoil`; `impact` is the plan's contact.
 * 2. A push kick keeps the same timing.
 * 3. A feint past the chamber's share is refused on `feint`; a kick at nothing on
 *    `at`.
 * 4. Two seeds draw two different deliveries, each within the cited range widened
 *    by two spreads, and refuse alike.
 * 5. The same parameters give the same postures.
 * 6. The support foot turns and lifts its heel around the fixed ball of the foot,
 *    then returns to its entry placement. Only it bears at impact.
 * 7. A reach to a nearby performer can be stopped early by a contact the
 *    performance reports. A distant marker has negative reach slack before the
 *    performance tests any contacts.
 *
 * @evidence contracts/development/common.md#meaningful-documentation The scenarios name the chamber, the contact, the recoil, the refusals and the seeds.
 * @evidence contracts/development/testing.md#behavioral-verification Plans the kick law on a synthetic context and reads its events, duration and postures.
 * @evidence contracts/development/testing.md#independent-expectations The expected seconds are the cited ranges read through the public Variation owner and the cited chamber share.
 */
export async function test_motions_striking_kick(): Promise<void> {
  const { kick } = AutoMovieMotionHumanStrike;
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const at: IAutoMovieMotionTarget = {
    kind: "point",
    frame: "world",
    at: { x: 0, y: 1.0, z: 0.8 },
  };
  const round: IAutoMovieMotionHumanKick.IParams = { technique: "round", at };
  const chamber: number = (0.074 + 0.14 * 1.02) / (0.074 + 0.25 * 1.02);
  const event = (plan: IAutoMovieMotionHumanActionPlan, name: string): number =>
    plan.events.find((e) => e.name === name)!.share * plan.duration;
  const delivery: number = AutoMovieMotionHumanVariation.quantity(
    motionActionContext(body, round),
    {
      range: STRIKING_RANGES.kickDelivery,
    },
  ).value;
  const recoil: number = AutoMovieMotionHumanVariation.quantity(
    motionActionContext(body, round),
    {
      range: STRIKING_RANGES.kickRecoil,
    },
  ).value;
  const context = motionActionContext(body, round);
  const plan: IAutoMovieMotionHumanActionPlan = kick.plan(context);
  // Sums of a few binary64 seconds: 1e-9 s.
  TestValidator.predicate(
    "a round kick chambers, lands and recoils on the cited phases",
    nclose(event(plan, "chamber"), chamber * delivery, 1e-9) &&
      nclose(event(plan, "impact"), delivery, 1e-9) &&
      nclose(plan.duration, delivery + recoil, 1e-9) &&
      plan.contact === "impact",
  );
  const push: IAutoMovieMotionHumanActionPlan = kick.plan(
    motionActionContext(body, { ...round, technique: "push" }),
  );
  TestValidator.predicate(
    "a push kick keeps the timing",
    nclose(event(push, "impact"), delivery, 1e-9),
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
    "a feint past the chamber and a kick at nothing are refused",
    refused(
      () => kick.plan(motionActionContext(body, { ...round, feint: 0.9 })),
      "feint",
    ) &&
      refused(
        () =>
          kick.plan(
            motionActionContext(body, { ...round, at: { kind: "none" } }),
          ),
        "at",
      ),
  );

  const range = STRIKING_RANGES.kickDelivery;
  const [a, b] = ["first", "second"].map((seed: string): number =>
    event(kick.plan(motionActionContext(body, round, { seed })), "impact"),
  );
  TestValidator.predicate(
    "two seeds draw two valid deliveries, and refuse alike",
    [a!, b!].every(
      (t: number): boolean =>
        t >= range.elite * (1 - 2 * range.scatter[0]) &&
        t <= range.novice * (1 + 2 * range.scatter[0]),
    ) &&
      a !== b &&
      ["first", "second"].every((seed: string): boolean =>
        refused(
          () =>
            kick.plan(
              motionActionContext(body, { ...round, feint: 0.9 }, { seed }),
            ),
          "feint",
        ),
      ),
  );

  const again: IAutoMovieMotionHumanActionPlan = kick.plan(
    motionActionContext(body, round),
  );
  TestValidator.predicate(
    "the same parameters give the same postures",
    [0, event(plan, "chamber"), event(plan, "impact"), plan.duration].every(
      (seconds: number): boolean =>
        JSON.stringify(plan.posture(seconds)) ===
        JSON.stringify(again.posture(seconds)),
    ),
  );

  const impact: number = event(plan, "impact");
  const share: number = impact / plan.duration;
  const bearing = plan.contacts.filter(
    (window) => window.from <= share && window.to > share,
  );
  TestValidator.predicate(
    "only the support foot bears at impact and reports its pivot socket",
    bearing.length === 1 &&
      bearing[0]!.part === "leftFoot" &&
      bearing[0]!.kind === "pivot" &&
      bearing[0]!.socket === "ball" &&
      bearing[0]!.support.kind === "ground" &&
      bearing[0]!.from === 0 &&
      bearing[0]!.to === 1,
  );

  function leftFoot(
    site: "ballLeft" | "heelLeft",
    seconds: number,
  ): IAutoMovieVector3 {
    return AutoMovieMotionHumanFrame.at(context, {
      target: { type: "site", site },
      seconds,
      before: plan.posture,
    }).position;
  }
  const ball: IAutoMovieVector3 = leftFoot("ballLeft", 0);
  const heel: IAutoMovieVector3 = leftFoot("heelLeft", 0);
  const raised: IAutoMovieVector3 = leftFoot("heelLeft", impact);
  // The public contact.point tolerance is 1 mm.
  TestValidator.predicate(
    "the displayed support foot turns and rocks about its fixed ball, then returns",
    [impact / 2, impact, plan.duration].every((seconds) =>
      vclose(leftFoot("ballLeft", seconds), ball, 0.001),
    ) &&
      Math.abs(raised.x - heel.x) > 0.001 &&
      raised.y > heel.y + 0.001 &&
      vclose(leftFoot("heelLeft", plan.duration), heel, 0.001),
  );

  const partnerAt: IAutoMovieVector3 = { x: 0, y: 0, z: 0.6 };
  const person: IAutoMovieMotionTarget = {
    kind: "person",
    subject: "partner",
    region: "hipLeft",
  };
  const staged = motionActionContext(
    body,
    { ...round, at: person },
    {
      partners: [
        {
          subject: "partner",
          body,
          plan: syntheticHumanPlan({
            duration: 2,
            posture: motionActionContext(body, {}, { at: partnerAt, yaw: 180 })
              .entry.posture,
          }),
        },
      ],
    },
  );
  const attempted: IAutoMovieMotionHumanActionPlan = kick.plan(staged);
  const contact: number = event(attempted, "impact");
  const beforeContact: number = contact * 0.9;
  const far: IAutoMovieMotionTarget = {
    kind: "point",
    frame: "world",
    at: { x: 0, y: 1, z: 3 },
  };
  function measure(
    target: IAutoMovieMotionTarget,
  ): IAutoMovieMotionHumanReach.IMeasured {
    return AutoMovieMotionHumanReach.measure(staged, {
      limb: "rightLeg",
      side: "right",
      effector: { type: "shin", side: "right", at: 0.7 },
      target: AutoMovieMotionHumanFrame.of(staged, { target, facing: "entry" }),
      seconds: contact,
    });
  }
  TestValidator.predicate(
    "the partner lies within reach and the distant marker lies beyond it",
    measure(person).slack > 0 && measure(far).slack < 0,
  );
  TestValidator.predicate(
    "the reachable strike offers a weapon with no stop before contact resolution",
    attempted.record?.().status === "reached" &&
      attempted.record().stop(contact) === undefined &&
      attempted.weapons?.length === 3 &&
      attempted.stop !== undefined,
  );
  attempted.stop!([
    {
      weapon: attempted.weapons![0]!.id,
      against: "partner",
      seconds: beforeContact,
    },
  ]);
  TestValidator.predicate(
    "a contact before impact stops the reachable strike at its own second",
    attempted.record?.().status === "reached" &&
      attempted.record().stop(beforeContact / 2) === undefined &&
      attempted.record().stop(contact) === beforeContact &&
      event(attempted, "impact") === contact,
  );
}
