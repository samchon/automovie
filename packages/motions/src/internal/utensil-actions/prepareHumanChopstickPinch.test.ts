import assert from "node:assert/strict";
import { test } from "vitest";
import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanProp,
} from "@automovie/interface";

import type {
  AutoMovieMotionHumanUtensilTasks,
} from "../../templates/everyday/utensil/AutoMovieMotionHumanUtensilTasks";
import { HeldToolPlan } from "../test/motions/handling/HeldToolPlan";
import { humanFixtureBody } from "../test/motions/humanFixtureBody";
import { motionActionContext } from "../test/motions/motionActionContext";
import { testAffordance } from "../test/motions/testAffordance";
import { prepareHumanChopstickPinch } from "./prepareHumanChopstickPinch";

/**
 * The index pinch runs only after the chopsticks' custody succeeds.
 *
 * Scenarios:
 * 1. Held chopsticks pinch on the index site and name the pinch decisive.
 * 2. Chopsticks the hand does not hold refuse on custody alone. The skipped
 *    pinch adds no second not-held finding.
 */
test("The index pinch runs only after the chopsticks' custody succeeds", async (): Promise<void> => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const { posture, wrist }: HeldToolPlan.IHeldEntry = HeldToolPlan.heldEntry(body);
  const { IDENTITY, ZERO }: typeof HeldToolPlan = HeldToolPlan;
  const chopsticks: IAutoMovieMotionHumanProp = {
    subject: "chopsticks",
    frame: wrist,
    points: {},
    affordances: [
      testAffordance("hinge", "slider", ZERO, IDENTITY, { travel: 0.003 }),
      testAffordance("upper", "button", { x: 0.04, y: 0, z: 0 }, IDENTITY, { rides: "hinge" }),
    ],
  };
  const params: AutoMovieMotionHumanUtensilTasks.IPinchChopsticks = {
    chopsticks: chopsticks.subject,
    side: "right",
    indexSite: "upper",
    pinchSeconds: 0.25,
    dwellSeconds: 0.125,
    openSeconds: 0.25,
  };

  const done: ReturnType<typeof prepareHumanChopstickPinch> = prepareHumanChopstickPinch(
    motionActionContext(body, params, { posture, props: [chopsticks], holds: { right: chopsticks.subject } }),
  );
  assert.ok(done.success, JSON.stringify(done.success ? [] : done.errors));
  assert.equal(done.value.drives.length, 1, "the pinch drive is published");
  assert.equal(done.value.decisive, "pinched", "the policy names the pinch decisive");

  const refused: ReturnType<typeof prepareHumanChopstickPinch> = prepareHumanChopstickPinch(
    motionActionContext(body, params, { posture, props: [chopsticks] }),
  );
  assert.ok(!refused.success, "an unheld pair refuses");
  assert.equal(refused.errors.length, 1, "the skipped pinch adds no finding");
});
