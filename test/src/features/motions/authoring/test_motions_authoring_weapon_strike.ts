import { AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  IAutoMovieMotionEvent,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanAuthoring,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanRefusal,
  IAutoMovieMotionHumanVariation,
  IAutoMovieMotionHumanWeapon,
  IAutoMovieVector3,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { AutoMovieMotionHumanAuthoring } from "../../../../../packages/motions/src/authoring/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanBase } from "../../../../../packages/motions/src/authoring/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanFrame } from "../../../../../packages/motions/src/authoring/AutoMovieMotionHumanFrame";
import { AutoMovieMotionHumanPhases } from "../../../../../packages/motions/src/authoring/AutoMovieMotionHumanPhases";
import { AutoMovieMotionHumanWeapon } from "../../../../../packages/motions/src/authoring/AutoMovieMotionHumanWeapon";
import { AutoMovieMotionHumanRefusal } from "../../../../../packages/motions/src/law/AutoMovieMotionHumanRefusal";
import { humanFixtureBody } from "../../internal/fixtures/humanFixtureBody";
import { motionActionContext } from "../../internal/motionActionContext";
import { syntheticHumanPlan } from "../../internal/synthetic/syntheticHumanPlan";

/** A lead straight punch's peak fist speed, novice to elite (Liu et al. 2022). */
const PEAK: IAutoMovieMotionHumanVariation.IRange = {
  key: "test.punch.peak",
  novice: 6.317,
  elite: 7.162,
  unit: "m/s",
  axis: "speed",
  source: {
    type: "cited",
    citation: "Liu et al. 2022, Frontiers in Physiology 13, 1015154",
  },
};

/**
 * The weapon owner's strike drives a limb's surface onto a target through
 * `AutoMovieMotionHumanReach.strike`, names its decisive event by outcome,
 * offers the limb only for a `stop`, and refuses props it cannot strike with.
 *
 * The performer stands at the origin facing +Z; the target is a world frame
 * 0.45 m ahead of its right upper arm's root, its +Y turned back toward the
 * performer. The phases are `windup` (0.1 s), `delivery` (0.25 s) and
 * `impact` (0.5 s): the strike launches at `delivery` and lands at `impact`.
 *
 * Scenarios:
 *
 * 1. A `land` strike of the right arm writes the right arm, names `contact` at
 *    the contact's share of the duration, offers no weapon, reports the arm's
 *    impact share default `strike.impactSpeed.arm` (0.78) and the peak range's
 *    key.
 * 2. A `stop` strike also offers the right arm, with the strike record whose
 *    end joint is the right hand and whose stop is undefined until a contact is
 *    committed.
 * 3. A `miss` names `passed` instead of `contact`, and a `feint` names `shown`;
 *    neither offers a weapon. A head butt lists its forehead goal for the
 *    trunk's lean, full at the contact, and names `contact`. An elbow strike
 *    at a point 0.95 upper arm ahead of the shoulder writes the arm and names
 *    `contact`.
 * 4. Refusals: instants out of order (`from`), a left-hand surface on the right
 *    arm and a held weapon with a `stop` (`effector`), a direction out of the
 *    surface (`through`), a head strike that would stop (`outcome`), a feint
 *    share of 1 (`outcome.share`), a miss clearance of 0 (`outcome.clearance`)
 *    and an impact share of 1.5 (`impact`).
 * 5. The same props give the same events and the same arm posture at three
 *    seconds, read in forward and reverse order.
 *
 * @evidence contracts/development/common.md#meaningful-documentation The scenarios name the outcome's event, the weapon, the defaults, the record and each refusal's axis.
 * @evidence contracts/development/testing.md#behavioral-verification Calls the strike with authored props per outcome and reads the part's events, weapons, defaults, variations and refusals.
 * @evidence contracts/development/testing.md#independent-expectations The event's share is the contact instant over the duration computed from the phase lengths; the default and the end joint are the documented contract values.
 */
export async function test_motions_authoring_weapon_strike(): Promise<void> {
  const body = await humanFixtureBody("m-average");
  const context: IAutoMovieMotionHumanActionContext = motionActionContext(
    body,
    {},
  );
  const phases: IAutoMovieMotionHumanPhases<string> =
    AutoMovieMotionHumanPhases.sequence(context, {
      phases: [
        { name: "windup", length: 0.1, fixed: true },
        { name: "delivery", length: 0.25, fixed: true },
        { name: "impact", length: 0.5, fixed: true },
      ],
    });
  const shoulder: IAutoMovieVector3 = AutoMovieMotionHumanFrame.at(context, {
    target: { type: "link", link: "rightUpperArm" },
    seconds: 0,
  }).position;
  const target: IAutoMovieMotionFrameTarget = {
    type: "world",
    transform: {
      position: { x: shoulder.x, y: shoulder.y, z: shoulder.z + 0.45 },
      // +Y turned to -Z: a quarter turn about -X.
      rotation: { x: -Math.SQRT1_2, y: 0, z: 0, w: Math.SQRT1_2 },
    },
  };
  function strike(
    outcome: IAutoMovieMotionHumanWeapon.IOutcome,
    more: Partial<IAutoMovieMotionHumanWeapon.IStrike<string>> = {},
  ): IAutoMovieMotionHumanAuthoring.IPart {
    return AutoMovieMotionHumanWeapon.strike(context, {
      phases,
      limb: "rightArm",
      target,
      outcome,
      peak: PEAK,
      from: "delivery",
      at: "impact",
      to: "end",
      ...more,
    });
  }
  const share: number = phases.at("impact") / phases.duration;
  function named(part: IAutoMovieMotionHumanAuthoring.IPart): string[] {
    return part.events.map((e: IAutoMovieMotionEvent): string => e.name);
  }

  // 1. A landed strike.
  const land: IAutoMovieMotionHumanAuthoring.IPart = strike({ type: "land" });
  TestValidator.predicate(
    "a landed strike writes the arm and names its contact",
    land.primitives.some((p) => p.channels.includes("rightArm")) &&
      land.events.some(
        (e: IAutoMovieMotionEvent): boolean =>
          e.name === "contact" && e.share === share,
      ) &&
      (land.weapons ?? []).length === 0 &&
      land.defaults.some(
        (d): boolean => d.key === "strike.impactSpeed.arm" && d.value === 0.78,
      ) &&
      (land.variations ?? []).some((v): boolean => v.key === PEAK.key),
  );

  // 2. A stopped strike offers the arm with its record.
  const stop: IAutoMovieMotionHumanAuthoring.IPart = strike({ type: "stop" });
  const weapon: IAutoMovieMotionHumanAuthoring.IWeapon | undefined =
    stop.weapons?.[0];
  TestValidator.predicate(
    "a stopped strike offers the arm with its record",
    stop.weapons?.length === 1 &&
      weapon!.rides.join() === "weapon.rightArm" &&
      named(stop).includes("contact") &&
      weapon!.record !== undefined,
  );

  // 3. A miss and a feint.
  const miss: IAutoMovieMotionHumanAuthoring.IPart = strike({
    type: "miss",
    clearance: 0.15,
  });
  const feint: IAutoMovieMotionHumanAuthoring.IPart = strike({
    type: "feint",
    share: 0.4,
  });
  TestValidator.predicate(
    "a miss names passed and a feint names shown, offering nothing",
    named(miss).includes("passed") &&
      !named(miss).includes("contact") &&
      feint.events.some(
        (e: IAutoMovieMotionEvent): boolean =>
          e.name === "shown" && e.share === share,
      ) &&
      (miss.weapons ?? []).length === 0 &&
      (feint.weapons ?? []).length === 0,
  );

  // A head butt: the trunk keeps the forehead on the target from the contact.
  const butt: IAutoMovieMotionHumanAuthoring.IPart = strike(
    { type: "land" },
    { effector: { type: "head" } },
  );
  TestValidator.predicate(
    "a head strike leans the trunk onto its target and names its contact",
    butt.leans.length === 1 &&
      butt.leans[0]!.at === phases.at("impact") &&
      butt.events.some(
        (e: IAutoMovieMotionEvent): boolean =>
          e.name === "contact" && e.share === share,
      ) &&
      (butt.weapons ?? []).length === 0,
  );

  // An elbow strike: the elbow driven onto a point one upper arm ahead of
  // the shoulder, the forearm folded behind it.
  const elbow: IAutoMovieMotionHumanAuthoring.IPart = strike(
    { type: "land" },
    {
      effector: { type: "elbow", side: "right" },
      target: {
        type: "world",
        transform: {
          position: {
            x: shoulder.x,
            y: shoulder.y,
            z: shoulder.z + 0.95 * body.measure.upperArm,
          },
          rotation: { x: -Math.SQRT1_2, y: 0, z: 0, w: Math.SQRT1_2 },
        },
      },
    },
  );
  // On the entry posture held, whose shoulder the target was placed from.
  const elbowPlan: IAutoMovieMotionHumanActionPlan =
    AutoMovieMotionHumanAuthoring.act(context, {
      phases,
      base: AutoMovieMotionHumanBase.entered(context, { phases }),
      parts: [elbow],
    });
  const landed: IAutoMovieVector3 = AutoMovieMotionHumanFrame.at(context, {
    target: { type: "link", link: "rightLowerArm" },
    seconds: phases.at("impact"),
    before: () => elbowPlan.posture(phases.at("impact")),
  }).position;
  TestValidator.predicate(
    "an elbow strike lays the elbow on its target at the contact",
    elbow.primitives.some((p) => p.channels.includes("rightArm")) &&
      named(elbow).includes("contact") &&
      // Within the endpoint scatter's few millimetres and the solve's fit.
      AutoMovieEngineVector3.distance(landed, {
        x: shoulder.x,
        y: shoulder.y,
        z: shoulder.z + 0.95 * body.measure.upperArm,
      }) < 0.03,
  );

  // 4. Refusals.
  const cases: readonly [string, () => unknown][] = [
    ["from", () => strike({ type: "land" }, { from: "impact", at: "delivery" })],
    [
      "effector",
      () =>
        strike({ type: "land" }, { effector: { type: "hand", side: "left" } }),
    ],
    [
      "effector",
      () =>
        strike({ type: "stop" }, { effector: { type: "held", prop: "stick" } }),
    ],
    ["through", () => strike({ type: "land" }, { through: { x: 0, y: 1, z: 0 } })],
    [
      "outcome",
      () => strike({ type: "stop" }, { effector: { type: "head" } }),
    ],
    ["outcome.share", () => strike({ type: "feint", share: 1 })],
    ["outcome.clearance", () => strike({ type: "miss", clearance: 0 })],
    ["impact", () => strike({ type: "land" }, { impact: 1.5 })],
  ];
  for (const [axis, run] of cases) {
    const found: IAutoMovieMotionHumanRefusal | null = refusal(run);
    TestValidator.predicate(
      `a strike is refused on ${axis}`,
      found !== null &&
        found.kind === "parameter" &&
        found.axis === axis &&
        found.fix.length > 0,
    );
  }

  // 5. Determinism, read forward and in reverse.
  const again: IAutoMovieMotionHumanAuthoring.IPart = strike({ type: "land" });
  const seconds: readonly number[] = [0.15, phases.at("impact"), 0.6];
  function arm(
    part: IAutoMovieMotionHumanAuthoring.IPart,
    order: readonly number[],
  ): string[] {
    const plan: IAutoMovieMotionHumanActionPlan =
      AutoMovieMotionHumanAuthoring.act(context, {
        phases,
        base: syntheticHumanPlan({ duration: phases.duration }),
        parts: [part],
      });
    const read: Map<number, string> = new Map();
    for (const t of order)
      read.set(t, JSON.stringify(plan.posture(t).limbs.rightArm ?? null));
    return seconds.map((t: number): string => read.get(t)!);
  }
  TestValidator.predicate(
    "the same props give the same events and arm, in any reading order",
    JSON.stringify(again.events) === JSON.stringify(land.events) &&
      JSON.stringify(arm(land, seconds)) ===
        JSON.stringify(arm(again, [...seconds].reverse())),
  );
}

/*
 * The refusal a call throws, or null when it returns.
 */
function refusal(run: () => unknown): IAutoMovieMotionHumanRefusal | null {
  try {
    run();
  } catch (error: unknown) {
    if (error instanceof AutoMovieMotionHumanRefusal) return error;
    throw error;
  }
  return null;
}
