import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanProp,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { before, describe, test } from "node:test";

import { humanFixtureBody } from "../../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { stockInfant } from "../../../../../tooling/test-runner/src/support/archetypes/fixtures/stockInfant";
import { motionActionContext } from "../../../../../tooling/test-runner/src/support/motions/motionActionContext";
import { AutoMovieMotionHumanHandFrame } from "../../authoring/AutoMovieMotionHumanHandFrame";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { createHumanObjectProp } from "../object-articulation/createHumanObjectProp";
import type { AutoMovieMotionHumanTasks } from "../../tasks/AutoMovieMotionHumanTasks";
import { prepareHumanInfantCradle } from "./prepareHumanInfantCradle";

/** The tolerance of a phase sum, seconds. */
const ROUNDING: number = 1e-9;

describe("prepareHumanInfantCradle", () => {
  let body: IAutoMovieMotionHumanBody;
  // The infant in the right hand's grip at entry.
  let infant: IAutoMovieMotionHumanProp;
  before(async () => {
    body = await humanFixtureBody("m-average");
    const standing: IAutoMovieMotionHumanActionContext = motionActionContext(body, {});
    infant = createHumanObjectProp("infant", stockInfant(), {
      at: AutoMovieMotionHumanHandFrame.prepareOfPose(body, "right", "grip")(standing.entry.pose).point,
      yaw: 0,
    });
  });

  const params = (): AutoMovieMotionHumanTasks.IHoldInfant => ({
    prop: infant.subject,
    approachSeconds: 1,
    holdSeconds: 1.5,
    sway: { amplitude: 0.01, period: 1 },
  });
  /** The context of a cradle with the entry holds and the infant as staged. */
  const context = (
    changed: Partial<AutoMovieMotionHumanTasks.IHoldInfant> = {},
    holds: Record<string, string> = { right: infant.subject },
    prop: IAutoMovieMotionHumanProp = infant,
  ) => motionActionContext(body, { ...params(), ...changed }, { props: [prop], holds });

  test("reaches the support hand over the approach, holds through the dwell and cuts at relax keeping the grip", () => {
    const plan: IAutoMovieMotionHumanPrepared = prepareHumanInfantCradle(context());
    const held = plan.events.filter(({ name }) => name === "held");
    assert.equal(held.length, 1);
    assert.ok(Math.abs(held[0]!.time - 1) <= ROUNDING);
    assert.ok(Math.abs(plan.events.find(({ name }) => name === "relax")!.time - 2.5) <= ROUNDING);
    assert.ok(Math.abs(plan.end - 2.5) <= ROUNDING);
    assert.equal(plan.decisive, "held");
    const [cut] = plan.interrupts.any ?? [];
    assert.deepEqual([cut?.window.start, cut?.window.end, cut?.keep?.includes("grip")], ["relax", 1, true]);
    assert.deepEqual(plan.launches, []);
  });

  test("keeps the entry grip arm on the infant and bears the other hand on it until held", () => {
    const plan: IAutoMovieMotionHumanPrepared = prepareHumanInfantCradle(context());
    assert.deepEqual(
      plan.holds.map(({ side, prop, start }) => [side, prop, start]),
      [["right", infant.subject, 0]],
    );
    const support = plan.contacts.find(({ kind, part }) => kind === "bear" && part === "leftHand");
    assert.deepEqual(support?.support, { kind: "prop", subject: infant.subject });
    assert.ok(0 < support!.start && Math.abs(support!.end - 1) <= ROUNDING);
  });

  test("refuses a hand that does not hold it, an occupied support hand, an infant without its sites and an instant approach", () => {
    for (const [build, axis] of [
      [() => context({ hand: "left" }), "prop"],
      [() => context({}, { right: infant.subject, left: "occupied" }), "hand"],
      [() => context({}, { right: infant.subject }, { ...infant, affordances: [] }), "prop"],
      [() => context({ approachSeconds: 0 }), "approachSeconds"],
    ] as const)
      assert.throws(
        (): unknown => prepareHumanInfantCradle(build()),
        (error: unknown): boolean => error instanceof AutoMovieMotionHumanRefusal && error.axis === axis,
      );
  });
});
