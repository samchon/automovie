import { AutoMovieArchetypeInfant } from "@automovie/archetypes";
import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanProp,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanHandFrame,
  AutoMovieMotionHumanObject,
  AutoMovieMotionHumanRefusal,
  AutoMovieMotionHumanTasks,
} from "@automovie/motions";
import { strict as assert } from "node:assert";

import { captureRefusal } from "../../internal/captureRefusal";
import { humanFixtureBody } from "../../internal/fixtures/humanFixtureBody";
import { motionActionContext } from "../../internal/motionActionContext";
import { nclose } from "../../internal/nclose";

/**
 * A cradle keeps entry custody and adds the other hand's support at `held`.
 *
 * Scenarios:
 * 1. The authored approach and dwell set the cues and the end cut.
 * 2. Entry custody selects the grip arm while the other arm bears on the prop.
 * 3. A wrong grip hand, occupied support hand, absent nape or instant approach refuses.
 *
 * @evidence contracts/development/common.md#meaningful-documentation The scenarios name the clock, support and adjacent refusals.
 * @evidence contracts/development/testing.md#behavioral-verification Calls the public cradle template on a staged stock prop and observes its plan.
 * @evidence contracts/development/testing.md#independent-expectations The authored seconds set the cues and contact share, and the entering prop fixes which hand keeps custody.
 */
export async function test_motions_tasks_hold_infant_plan(): Promise<void> {
  const body: Awaited<ReturnType<typeof humanFixtureBody>> =
    await humanFixtureBody("m-average");
  const standing: IAutoMovieMotionHumanActionContext = motionActionContext(
    body,
    {},
  );
  const grip: ReturnType<typeof AutoMovieMotionHumanHandFrame.prepareOfPose> =
    AutoMovieMotionHumanHandFrame.prepareOfPose(body, "right", "grip");
  const prop: IAutoMovieMotionHumanProp = AutoMovieMotionHumanObject.prop(
    "infant",
    AutoMovieArchetypeInfant.create(),
    { at: grip(standing.entry.pose).point, yaw: 0 },
  );
  const params: AutoMovieMotionHumanTasks.IHoldInfant = {
    prop: prop.subject,
    approachSeconds: 1,
    holdSeconds: 1.5,
    sway: { amplitude: 0.01, period: 1 },
  };
  const entry = { props: [prop], holds: { right: prop.subject } };
  const context: IAutoMovieMotionHumanActionContext<
    AutoMovieMotionHumanTasks.IHoldInfant
  > = motionActionContext(body, params, entry);
  const plan: IAutoMovieMotionHumanPrepared =
    AutoMovieMotionHumanTasks.holdInfant(context);
  const held = plan.events.filter(({ name }) => name === "held");
  const relax = plan.events.find(({ name }) => name === "relax");
  assert.equal(held.length, 1);
  assert.ok(nclose(held[0]!.time, 1) && nclose(relax?.time ?? -1, 2.5));
  assert.ok(nclose(plan.end, 2.5));
  assert.equal(plan.decisive, "held");
  const cut = plan.interrupts.any?.[0];
  assert.equal(cut?.window.start, "relax");
  assert.equal(cut?.window.end, 1);
  assert.ok(cut?.keep?.includes("grip"));
  assert.equal(plan.holds.length, 1);
  assert.equal(plan.holds[0]!.side, "right");
  assert.equal(plan.holds[0]!.prop, prop.subject);
  assert.ok(nclose(plan.holds[0]!.start, 0));
  const support = plan.contacts.find(({ kind, part }) =>
    kind === "bear" && part === "leftHand",
  );
  assert.ok(
    support?.support.kind === "prop" && support.support.subject === prop.subject,
  );
  assert.ok(nclose(support.start, 0.4) && nclose(support.end, 1));
  assert.equal(plan.launches.length, 0);

  assert.equal(captureRefusal(AutoMovieMotionHumanRefusal, () =>
    AutoMovieMotionHumanTasks.holdInfant({
      ...context,
      params: { ...params, hand: "left" },
    }),
  )?.axis, "prop");
  assert.equal(captureRefusal(AutoMovieMotionHumanRefusal, () =>
    AutoMovieMotionHumanTasks.holdInfant(motionActionContext(body, params, {
      ...entry,
      holds: { ...entry.holds, left: "occupied" },
    })),
  )?.axis, "hand");
  assert.equal(captureRefusal(AutoMovieMotionHumanRefusal, () =>
    AutoMovieMotionHumanTasks.holdInfant(motionActionContext(body, params, {
      ...entry,
      props: [{ ...prop, affordances: [] }],
    })),
  )?.axis, "prop");
  assert.equal(captureRefusal(AutoMovieMotionHumanRefusal, () =>
    AutoMovieMotionHumanTasks.holdInfant({
      ...context,
      params: { ...params, approachSeconds: 0 },
    }),
  )?.axis, "approachSeconds");
}
