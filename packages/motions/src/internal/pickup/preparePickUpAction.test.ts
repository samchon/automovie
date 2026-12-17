import { AutoMovieCoreBoneIndex } from "@automovie/core";
import type {
  IAutoMovieMotionEvent,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPickUp,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanProp,
  IAutoMovieResolvedBone,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieMotionHumanPosture } from "../../primitives/human/posture/AutoMovieMotionHumanPosture";
import { pickUpBottle } from "../test/motions/authoring/pickUpBottle";
import { humanFixtureBody } from "../test/motions/humanFixtureBody";
import { motionActionContext } from "../test/motions/motionActionContext";
import { PICKUP_CUTS } from "./PICKUP_CUTS";
import { preparePickUpAction } from "./preparePickUpAction";

/**
 * A standing right hand takes a bottle at 85 percent of its reach and lifts it
 * 0.1 m.
 *
 * 1. The grip closes, the load phase holds the bottle on its support for at
 *    least `grip.load`, and only then does it rise: `gripClosed` precedes
 *    `lifted`, both within the act (Johansson and Westling 1984).
 * 2. The right hand owns the bottle from the closure to the act's end, at the
 *    authored handle with its power grip; the left hand takes nothing.
 * 3. The act is decided at the closure, plays over another act, and carries
 *    the pickup's cut table, whose windows name instants the act publishes.
 */
test("takes and lifts a bottle in the right hand, owning it from the closure past the load phase", async (): Promise<void> => {
  const { context }: IBottleContext = await bottleContext();
  const pickup: ReturnType<typeof preparePickUpAction> = preparePickUpAction(context);
  if (!pickup.success) assert.fail(JSON.stringify(pickup.errors));
  const plan: IAutoMovieMotionHumanPrepared = pickup.value;

  const closed: number = event(plan, "gripClosed");
  const lifted: number = event(plan, "lifted");
  const load: number = used(plan, "grip.load");
  assert.ok(closed > 0, "the hand travels before it closes");
  assert.ok(lifted - closed >= load - 1e-9, "the load phase precedes the rise");
  assert.ok(lifted <= plan.end + 1e-9, "the lift ends within the act");

  const grips: IAutoMovieMotionHumanPrepared["contacts"] = plan.contacts.filter(
    ({ kind }: IAutoMovieMotionHumanPrepared["contacts"][number]): boolean => kind === "grip",
  );
  assert.equal(grips.length, 1, "one hand grips");
  const grip: IAutoMovieMotionHumanPrepared["contacts"][number] = grips[0]!;
  assert.deepEqual([grip.part, grip.support], ["rightHand", { kind: "prop", subject: "bottle", followDisplayedHand: true }]);
  assert.ok(Math.abs(grip.start - closed / plan.end) < 1e-9, "the grip bears from the closure");
  assert.equal(grip.end, 1, "the grip is kept to the act's end");

  assert.equal(plan.holds.length, 1, "one prop is taken in hand");
  const hold: IAutoMovieMotionHumanPrepared["holds"][number] = plan.holds[0]!;
  assert.deepEqual(
    [hold.side, hold.prop, hold.site, hold.grip],
    ["right", "bottle", "handle", "power"],
  );
  assert.ok(Math.abs(hold.start - closed / plan.end) < 1e-9, "custody begins at the closure");

  assert.equal(plan.family, "pickUp");
  assert.equal(plan.decisive, "gripClosed");
  assert.equal(plan.overlay, true);
  assert.equal(plan.interrupts, PICKUP_CUTS, "the shared cut table by identity");
});

/**
 * Naming a prop the scene lacks refuses the act and publishes no plan.
 */
test("refuses a pickup of a prop absent from the scene", async (): Promise<void> => {
  const { body, bottle }: IBottleContext = await bottleContext();
  const missing: ReturnType<typeof preparePickUpAction> = preparePickUpAction(
    motionActionContext<IAutoMovieMotionHumanPickUp.IParams>(
      body,
      { prop: "absent", handle: "handle", hand: "right", lift: 0.1 },
      { props: [bottle] },
    ),
  );
  assert.ok(!missing.success);
  assert.equal(missing.value, null);
  assert.ok(missing.errors.length > 0);
});

/** The standing body, a bottle within its right arm's reach, and the pickup's context. */
async function bottleContext(): Promise<IBottleContext> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const rest: IAutoMovieMotionHumanActionContext = motionActionContext(body, {});
  const shoulder: IAutoMovieResolvedBone["worldPosition"] = body.poseResolution
    .prepareBones(["rightUpperArm"])
    .map(AutoMovieMotionHumanPosture.prepareDisplay(body)(rest.entry.posture))[AutoMovieCoreBoneIndex.rightUpperArm]!
    .worldPosition;
  const { bottle }: ReturnType<typeof pickUpBottle> = pickUpBottle(body, shoulder, 0.035, "bottle", "handle");
  return {
    body,
    bottle,
    context: motionActionContext<IAutoMovieMotionHumanPickUp.IParams>(
      body,
      { prop: "bottle", handle: "handle", hand: "right", lift: 0.1 },
      { props: [bottle] },
    ),
  };
}

/** The second of a named instant the plan publishes. */
function event(plan: IAutoMovieMotionHumanPrepared, name: string): number {
  const found: IAutoMovieMotionEvent | undefined = plan.events.find(
    (e: IAutoMovieMotionEvent): boolean => e.name === name,
  );
  assert.ok(found !== undefined, `publishes ${name}`);
  return found.time;
}

/** The value a plan reports it read for a defaults key. */
function used(plan: IAutoMovieMotionHumanPrepared, key: string): number {
  const found: IAutoMovieMotionHumanPrepared["defaults"][number] | undefined = plan.defaults.find(
    (use: IAutoMovieMotionHumanPrepared["defaults"][number]): boolean => use.key === key,
  );
  assert.ok(found !== undefined && typeof found.value === "number", `reports ${key}`);
  return found.value;
}

/** The standing body, its bottle and the pickup's context. */
interface IBottleContext {
  body: IAutoMovieMotionHumanBody;
  bottle: IAutoMovieMotionHumanProp;
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanPickUp.IParams>;
}
