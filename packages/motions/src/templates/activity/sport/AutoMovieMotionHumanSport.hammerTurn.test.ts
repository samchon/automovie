import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieArchetypeHammerThrow } from "@automovie/archetypes";
import { AutoMovieCoreQuaternion, AutoMovieCoreRigidTransform, AutoMovieCoreVector3 } from "@automovie/core";
import type {
  IAutoMovieAffordance,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanFoot,
  IAutoMovieMotionHumanGrip,
  IAutoMovieMotionHumanHammerTurn,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanPreparedContact,
  IAutoMovieMotionHumanProp,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IHammerTurnHeldPlan } from "../../../internal/field-athletics/IHammerTurnHeldPlan";
import type { IHammerTurnPlan } from "../../../internal/field-athletics/IHammerTurnPlan";
import { planHammerTurn } from "../../../internal/field-athletics/planHammerTurn";
import { planHammerTurnHeld } from "../../../internal/field-athletics/planHammerTurnHeld";
import { readMotionFinding } from "../../../internal/test/motions/readMotionFinding";
import { humanFixtureBody } from "../../../internal/test/motions/humanFixtureBody";
import { motionActionContext } from "../../../internal/test/motions/motionActionContext";
import { requireMotionValue } from "../../../internal/test/motions/requireMotionValue";
import { requireArchetypeFixture } from "../../../internal/test/requireArchetypeFixture";
import { AutoMovieMotionHumanGrip } from "../../../primitives/human/authoring/custody/AutoMovieMotionHumanGrip";
import { AutoMovieMotionHumanFoot } from "../../../primitives/human/authoring/foot/AutoMovieMotionHumanFoot";
import { AutoMovieMotionHumanSport } from "./AutoMovieMotionHumanSport";

/**
 * Each full hammer turn transfers through a heel and a ball before release.
 */
test("lays heel-ball turns and releases the implement at the grip's measured rate", async (): Promise<void> => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  // Both hands before the chest with the elbows well bent, so the supporting
  // hand reaches the handle the carrying hand holds.
  const rest: IAutoMovieMotionHumanPosture = motionActionContext(body, {}).entry.posture;
  const posture: IAutoMovieMotionHumanPosture = {
    ...rest,
    joints: {
      ...rest.joints,
      leftUpperArm: [30, 8, 0],
      leftLowerArm: [85, 0, 0],
      rightUpperArm: [30, 8, 0],
      rightLowerArm: [85, 0, 0],
    },
  };
  // The men's hammer, carried where the lead hand grips its handle, so the
  // overlapping supporting hand also closes on it.
  const model: NonNullable<
    Extract<ReturnType<typeof AutoMovieArchetypeHammerThrow.create>, { success: true }>["value"]
  > = requireArchetypeFixture(AutoMovieArchetypeHammerThrow.create({ kind: "men" }));
  const handle: IAutoMovieAffordance | undefined = model.affordances.find(({ id }: IAutoMovieAffordance): boolean => id === "handle");
  assert.ok(handle !== undefined);
  const hammer: IAutoMovieMotionHumanProp = {
    subject: "hammer",
    frame: { position: { x: 0, y: 0, z: 0 }, rotation: AutoMovieCoreQuaternion.identity() },
    points: {},
    affordances: [handle],
    shapes: model.shapes(),
    body: model.body,
  };
  const { goal }: IAutoMovieMotionHumanGrip.IHeld = requireMotionValue(requireMotionValue(AutoMovieMotionHumanGrip.prepareAt(
    motionActionContext(body, {}, { posture, props: [hammer] }),
    { target: { type: "site", entity: hammer.subject, site: "handle" }, side: "right" },
  ))(0));
  assert.ok(goal.rotation !== undefined);
  const carried: IAutoMovieRigidTransform = AutoMovieCoreRigidTransform.prepareRelative({
    position: goal.point, rotation: goal.rotation,
  })(hammer.frame);
  const entered: IAutoMovieMotionHumanActionContext = motionActionContext(body, {}, {
    posture, props: [hammer], holds: { right: hammer.subject }, carried: { right: carried },
  });

  // Each whole turn carries the entered stance one heel step along: the lead
  // foot turns on its heel to the heel key's heading, on its ball back to the
  // entered heading, and the returning sole lands at its entered offset from
  // the next heel. The heel and ball keys split the turn as the
  // throwing-circle scene does, so the returning foot bears through 44
  // degrees of turn.
  const [heel, ball]: readonly IAutoMovieMotionHumanFoot.ISocket[] = AutoMovieMotionHumanFoot.prepareSockets(entered, { side: "left" })();
  const { target: sole }: ReturnType<typeof AutoMovieMotionHumanFoot.entryContact> = AutoMovieMotionHumanFoot.entryContact(entered, "right");
  assert.ok(heel !== undefined && ball !== undefined && sole.type === "world");
  const heading = (yaw: number): IAutoMovieQuaternion => ({ x: 0, y: Math.sin((yaw * Math.PI) / 360), z: 0, w: Math.cos((yaw * Math.PI) / 360) });
  const pose = (yaw: number): IAutoMovieMotionHumanHammerTurn["windup"]["posture"] => ({ yaw, pitch: 0, roll: 0, lift: 0, joints: {} });
  const beat = (yaw: number, position: IAutoMovieVector3, facing: number): IAutoMovieMotionHumanHammerTurn.IPlant => ({
    seconds: 0.125, posture: pose(yaw), target: { type: "world", transform: { position, rotation: heading(facing) } },
  });
  const foot: IAutoMovieVector3 = AutoMovieCoreVector3.subtract(ball.point, heel.point);
  const toe: IAutoMovieVector3 = AutoMovieCoreQuaternion.rotateVector(heading(156), foot);
  const step: IAutoMovieVector3 = AutoMovieCoreVector3.subtract(toe, foot);
  const turns: IAutoMovieMotionHumanHammerTurn.ITurn[] = [0, 1].map((index: number): IAutoMovieMotionHumanHammerTurn.ITurn => {
    const yaw: number = 360 * index;
    const pivot: IAutoMovieVector3 = AutoMovieCoreVector3.addScaled(heel.point, step, index);
    return {
      heel: beat(yaw + 156, pivot, yaw),
      ball: beat(yaw + 316, AutoMovieCoreVector3.add(pivot, toe), yaw + 156),
      plant: beat(yaw + 360, AutoMovieCoreVector3.addScaled(sole.transform.position, step, index + 1), yaw + 360),
    };
  });
  const implement: IAutoMovieMotionHumanHammerTurn.IImplement = { prop: "hammer", hand: "right", support: "handle", freedom: { type: "fixed" } };
  const params: IAutoMovieMotionHumanHammerTurn = {
    pivot: "left",
    windup: { seconds: 0.25, posture: pose(0) },
    turns,
    recovery: { seconds: 0.25, posture: pose(750) },
    release: true,
    implement,
  };
  const context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanHammerTurn> = { ...entered, params };
  const plan: IHammerTurnPlan = requireMotionValue(planHammerTurn(context));
  assert.deepEqual(plan.support.contacts.filter(({ kind }) => kind === "pivot").map(({ effector }) =>
    effector.type === "foot" ? [effector.side, effector.point] : [],
  ), [["left", "heel"], ["left", "ball"], ["left", "heel"], ["left", "ball"]]);
  assert.equal(plan.support.keys?.find(({ time }) => time === "plant1")?.stop, false);

  const held: IHammerTurnHeldPlan = requireMotionValue(planHammerTurnHeld(context, plan.phases, implement, true));
  assert.equal(held.grip.side, "left");
  assert.equal(held.grip.release, "release");
  assert.deepEqual(held.launch?.aim, { type: "inherit" });
  assert.equal(plan.decisive, "release");
  assert.ok(held.launch !== undefined);
  assert.deepEqual([held.launch.prop, plan.phases.time(held.launch.time)], ["hammer", 1]);

  // The checked release publishes the launch with the opened hand only when
  // the inherited speed is admitted; a kept implement launches nothing.
  const released: IAutoMovieMotionHumanPrepared = requireMotionValue(AutoMovieMotionHumanSport.hammerTurn(context));
  assert.equal(released.decisive, "release");
  assert.equal(released.launches.length, 1);
  const [launch]: IAutoMovieMotionHumanPrepared["launches"] = released.launches;
  assert.equal(launch!.prop, "hammer");
  assert.ok(Math.abs(launch!.time - 1) < 1e-9, "at the release");
  assert.ok(Math.hypot(launch!.velocity.x, launch!.velocity.y, launch!.velocity.z) > 0, "at an admitted speed");
  const kept: IAutoMovieMotionHumanPrepared = requireMotionValue(AutoMovieMotionHumanSport.hammerTurn({
    ...context, params: { ...params, release: false },
  }));
  assert.equal(kept.launches.length, 0);
  // Kept, the entered hand carries the hammer through the act and the
  // supporting hand's handle grip is never released.
  const hammerGrip = (side: "left" | "right"): IAutoMovieMotionHumanPreparedContact[] => kept.contacts.filter(({ part, kind, support }) =>
    part === `${side}Hand` && kind === "grip" && support.kind === "prop" && support.subject === "hammer");
  assert.ok(hammerGrip("right").some(({ start, end }) => start === 0 && end === 1), "the lead hand carries the hammer");
  assert.ok(hammerGrip("left").length > 0, "the supporting hand grips the handle");
  assert.ok(hammerGrip("left").every(({ end }) => end === 1), "without release the handle grip holds to the end");
  // A held implement named in the wrong hand refuses after the admitted
  // stance, keeping that stance and launching nothing.
  const misheld: ReturnType<typeof AutoMovieMotionHumanSport.hammerTurn> = AutoMovieMotionHumanSport.hammerTurn({
    ...context, params: { ...params, release: false, implement: { ...implement, hand: "left" } },
  });
  assert.ok(!misheld.success);
  assert.equal(readMotionFinding(misheld).axis, "implement.prop");
  assert.ok(misheld.value !== null, "the admitted stance is retained");
  assert.equal(misheld.value.launches.length, 0);

  // Empty hands rehearse the same turns: nothing is gripped or launched, and
  // the act ends on the release only when one is asked.
  const { implement: _implement, ...rehearsal }: IAutoMovieMotionHumanHammerTurn = params;
  for (const [release, decisive] of [[true, "release"], [false, "turn2"]] as const) {
    const mimed: IAutoMovieMotionHumanPrepared = requireMotionValue(AutoMovieMotionHumanSport.hammerTurn(
      motionActionContext(body, { ...rehearsal, release }, { posture }),
    ));
    assert.equal(mimed.decisive, decisive);
    assert.equal(mimed.launches.length, 0);
    assert.ok(mimed.contacts.every(({ kind }) => kind !== "grip"), "no hand grips");
  }

  const [first]: IAutoMovieMotionHumanHammerTurn.ITurn[] = turns;
  const declined: ReturnType<typeof AutoMovieMotionHumanSport.hammerTurn> = AutoMovieMotionHumanSport.hammerTurn({
    ...context,
    params: {
      ...params,
      turns: [{
        heel: { ...first!.heel, posture: pose(90) },
        ball: { ...first!.ball, posture: pose(180) },
        plant: { ...first!.plant, posture: pose(270) },
      }],
    },
  });
  assert.equal(readMotionFinding(declined).axis, "turns[0]");
  assert.equal(declined.value, null);
});
