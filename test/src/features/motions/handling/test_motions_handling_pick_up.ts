import { AutoMovieArchetypeBox } from "@automovie/archetypes";
import {
  AutoMovieEngineFilmTolerance,
  AutoMovieEngineQuaternion,
} from "@automovie/engine";
import type {
  IAutoMovieMotionEvent,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanPickUp,
  IAutoMovieMotionHumanProp,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanObject,
  AutoMovieMotionHumanRefusal,
} from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { pickUp } from "../../../../../packages/motions/src/handling/internal/pickUp";
import { humanFixtureBody } from "../../internal/fixtures/humanFixtureBody";
import { motionActionContext } from "../../internal/motionActionContext";

/**
 * A pick up grips a prop's handle, lifts it clear and brings it in to carry,
 * keeping it in the hand after the act; a second hand only steadies a prop the
 * other carries.
 *
 * On an m-average performer before a carton with side handles on a table:
 *
 * 1. Picking the right handle up with the right hand names `gripClosed`,
 *    `liftOff`, `lifted` and `upright` once each, in clock order, with `upright`
 *    at the end and `grip` at the closure.
 * 2. The hand grips the carton from `gripClosed` to the end and holds it from
 *    `gripClosed` past the act.
 * 3. The same pick up twice gives the same samples, and another seed changes
 *    no refusal.
 * 4. With the left hand already carrying the carton, the right hand's pick up
 *    lifts nothing (`gripClosed` and `lifted` at one instant), leaves no hold
 *    of its own, and asking it a lift refuses on `lift`.
 * 5. A negative lift refuses on `lift`.
 * 6. The carton is brought in upright: at `upright` its up axis lies within the
 *    film's contact attitude bound (`AutoMovieEngineFilmTolerance.SITE_ATTITUDE`,
 *    5 degrees) of the vertical it rested on.
 *
 * @evidence contracts/development/common.md#meaningful-documentation The scenarios name the pick up's instants, its hold, the steadying hand and the refusals.
 * @evidence contracts/development/testing.md#behavioral-verification Plans the law on a stored body and a stock carton and reads the plan's events, grip windows and holds.
 * @evidence contracts/development/testing.md#independent-expectations The grip window and the hold start at the `gripClosed` share and the window runs to the action's end, since custody is taken at the closure and kept; a steadying hand has no lift phase, so its lift ends where its grip closes.
 */
export async function test_motions_handling_pick_up(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const carton: IAutoMovieMotionHumanProp = AutoMovieMotionHumanObject.prop(
    "carton",
    AutoMovieArchetypeBox.create({
      width: 0.43,
      height: 0.33,
      depth: 0.36,
      sideHandles: true,
    }),
    { at: { x: 0, y: 0.8, z: 0.45 }, yaw: 0 },
  );
  function contextFor(
    params: IAutoMovieMotionHumanPickUp.IParams,
    options: motionActionContext.IOptions = {},
  ): IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanPickUp.IParams> {
    return motionActionContext(body, params, { props: [carton], ...options });
  }
  const params: IAutoMovieMotionHumanPickUp.IParams = {
    prop: "carton",
    handle: "right",
    hand: "right",
  };
  const plan: IAutoMovieMotionHumanActionPlan = pickUp.plan(contextFor(params));
  const order: string[] = ["gripClosed", "liftOff", "lifted", "upright"];
  const shares: number[] = order.map((name: string): number => share(plan, name));
  TestValidator.predicate(
    "instants in clock order, upright at the end",
    shares.every((s: number, i: number): boolean => i === 0 || shares[i - 1]! < s) &&
      shares[3] === 1,
  );
  TestValidator.equals("grip names the closure", share(plan, "grip"), shares[0]);
  const grip: IAutoMovieMotionHumanContactWindow | undefined = plan.contacts.find(
    (c: IAutoMovieMotionHumanContactWindow): boolean =>
      c.kind === "grip" &&
      c.part === "rightHand" &&
      c.support.kind === "prop" &&
      c.support.subject === "carton",
  );
  TestValidator.predicate(
    "grips from gripClosed to the end",
    grip !== undefined && grip.from === shares[0] && grip.to === 1,
  );
  TestValidator.predicate(
    "holds the carton from gripClosed",
    (plan.holds ?? []).some(
      (h) => h.prop === "carton" && h.side === "right" && h.from === shares[0],
    ),
  );
  // The carton rides the hand rigidly from `gripClosed`, so its up axis at
  // `upright` is the hand's turn since the closure applied to the vertical it
  // rested on.
  const hand = (seconds: number) =>
    motionActionContext
      .display(body, plan.posture(seconds))
      .bones.get("rightHand")!.worldRotation;
  const up = AutoMovieEngineQuaternion.rotateVector(
    AutoMovieEngineQuaternion.multiply(
      hand(plan.duration),
      AutoMovieEngineQuaternion.inverse(hand(shares[0]! * plan.duration)),
    ),
    { x: 0, y: 1, z: 0 },
  );
  TestValidator.predicate(
    "brought in upright",
    (Math.acos(Math.min(1, up.y)) * 180) / Math.PI <=
      AutoMovieEngineFilmTolerance.SITE_ATTITUDE,
  );
  const samples = (p: IAutoMovieMotionHumanActionPlan): string =>
    JSON.stringify([0, 0.25, 0.5, 0.75, 1].map((s: number) => p.posture(s * p.duration)));
  TestValidator.equals(
    "deterministic",
    samples(pickUp.plan(contextFor(params))),
    samples(plan),
  );

  const carried: motionActionContext.IOptions = { holds: { left: "carton" } };
  const steadied: IAutoMovieMotionHumanActionPlan = pickUp.plan(
    contextFor(params, carried),
  );
  TestValidator.predicate(
    "a steadying hand lifts nothing and takes no hold",
    share(steadied, "gripClosed") === share(steadied, "lifted") &&
      (steadied.holds ?? []).every((h) => h.side !== "right"),
  );
  TestValidator.equals(
    "a steadying hand asked to lift refuses",
    refusal(() => pickUp.plan(contextFor({ ...params, lift: 0.1 }, carried))),
    "lift",
  );
  TestValidator.equals(
    "a negative lift refuses",
    refusal(() => pickUp.plan(contextFor({ ...params, lift: -0.1 }))),
    "lift",
  );
  TestValidator.equals(
    "the refusal does not depend on the seed",
    refusal(() =>
      pickUp.plan(contextFor({ ...params, lift: -0.1 }, { seed: "other" })),
    ),
    "lift",
  );
}

/*
 * A plan event's share.
 */
function share(plan: IAutoMovieMotionHumanActionPlan, name: string): number {
  const events: IAutoMovieMotionEvent[] = plan.events.filter(
    (e: IAutoMovieMotionEvent): boolean => e.name === name,
  );
  TestValidator.equals(`${name} declared once`, events.length, 1);
  return events[0]!.share;
}

/*
 * The axis a plan refuses on, or none when it plans.
 */
function refusal(run: () => unknown): string | undefined {
  try {
    run();
  } catch (error) {
    if (error instanceof AutoMovieMotionHumanRefusal) return error.axis;
    throw error;
  }
  return undefined;
}
