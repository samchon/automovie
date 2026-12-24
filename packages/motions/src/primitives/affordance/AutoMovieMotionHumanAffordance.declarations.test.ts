import { AutoMovieArchetypeDoor } from "@automovie/archetypes";
import assert from "node:assert/strict";
import { test } from "vitest";

import { here } from "../../internal/test/here";
import { motionSession } from "../../internal/test/motions/humanPerformance";
import { movementRig } from "../../internal/test/motions/movementRig";
import { AutoMovieMotionHumanChain } from "../human/chain/AutoMovieMotionHumanChain";
import { AutoMovieMotionHumanAffordance } from "./AutoMovieMotionHumanAffordance";

test("the same moving door site controls the reach and grip", () => {
  const compiler = motionSession();
  const door = AutoMovieArchetypeDoor.create({
    kind: "hinged",
    hinge: "right",
    hardware: "lever",
    id: "door",
    location: here(),
  }, 1);
  const reader = compiler.model.prepare(door, { tables: ["site"], sites: ["pull"] });
  if (!reader.success) assert.fail(JSON.stringify(reader.errors));
  function pull(angle: number) {
    if (!reader.success) assert.fail(JSON.stringify(reader.errors));
    const result = reader.value.read({
      type: "site", id: "pull", state: { hinge: [angle] },
      placement: {
        translation: { x: 0, y: 0, z: 0.4 },
        rotation: movementRig.ORIGIN.rotation, scale: { x: 1, y: 1, z: 1 },
      },
    });
    if (!result.success) assert.fail(JSON.stringify(result.errors));
    return result.value.frame.translation;
  }
  assert.notDeepEqual(pull(0), pull(45));
  const [action] = AutoMovieMotionHumanChain.subject("a").play({
    ...AutoMovieMotionHumanAffordance.openDoor({
      door: "door", handle: "pull", duration: 2.5, hand: "right",
    }),
    id: "open", location: door.location,
  }).actions;
  assert.ok(action?.program.type === "program");
  const program = compiler.motion.author.program(action.program);
  if (!program.success) assert.fail(JSON.stringify(program.errors));
  const [actor] = action.bindings;
  assert.ok(actor?.type === "human");
  const handle = actor.binding?.operands?.handle;
  assert.ok(handle?.type === "gripOn");
  assert.equal(handle.props.take, false);
  assert.equal(handle.props.time, "held");
  assert.deepEqual(handle.props.target, { type: "site", entity: "door", site: "pull" });
  assert.deepEqual(actor.binding?.timing?.phases[0]?.length, {
    type: "aimed",
    reach: { type: "effector", limb: "rightArm", side: "right", target: handle.props.target },
    target: { type: "grip", target: handle.props.target, side: "right" },
  });
});

test("an inserted tip either comes back in custody or is placed at depth", () => {
  for (const outcome of [{ type: "withdraw" }, { type: "seat", retreat: 0.06 }] as const) {
    const play = AutoMovieMotionHumanAffordance.operate({
      type: "insert", prop: "pin", tip: "tip", depth: 0.04, side: "right",
      socket: { type: "site", entity: "block", site: "socket" }, outcome,
    });
    const parts = play.binding?.groups?.operation;
    const withdraws = outcome.type === "withdraw";
    assert.deepEqual(parts?.map((part) => part.type),
      withdraws ? ["reachArm", "custodyCarry"] : ["custodyPlace"]);
    const stroke = play.binding?.timing?.phases[1]?.length;
    assert.ok(typeof stroke === "object" && stroke.type === "operation");
    assert.equal(stroke.end, withdraws ? undefined : "home1");
  }
});

test("a tip goes in and out as often as it is told, and a seated one comes along the axis from the stated distance", () => {
  const insertion = {
    type: "insert", prop: "file", tip: "tip", depth: 0.04, side: "right",
    socket: { type: "site", entity: "block", site: "socket" },
  } as const;
  for (const strokes of [undefined, 1, 4]) {
    const filed = AutoMovieMotionHumanAffordance.operate({
      ...insertion, outcome: { type: "withdraw", ...(strokes === undefined ? {} : { strokes }) },
    });
    const [reach] = filed.binding?.groups?.operation ?? [];
    assert.ok(reach?.type === "reachArm");
    const stroke = reach.props.stages[1];
    assert.ok(stroke?.type === "stroke");
    assert.equal(stroke.count, strokes ?? 1);
    const length = filed.binding?.timing?.phases[1]?.length;
    assert.ok(typeof length === "object" && length.type === "operation" && length.operation.type === "of");
    assert.equal(length.operation.props.count, strokes ?? 1);
  }
  for (const setback of [undefined, 0.03]) {
    const seated = AutoMovieMotionHumanAffordance.operate({
      ...insertion, outcome: { type: "seat", retreat: 0.06, ...(setback === undefined ? {} : { setback }) },
    });
    const [place] = seated.binding?.groups?.operation ?? [];
    assert.ok(place?.type === "custodyPlace");
    assert.deepEqual([place.props.setback, place.props.retreat], [setback ?? 0, 0.06]);
  }
});

test("affordance declarations honor explicit reach pace, gripClosed, stroke and relax timings", () => {
  const pace = { amount: 0.5, seconds: 1 };
  const driven = AutoMovieMotionHumanAffordance.operate({
    type: "drive",
    target: { type: "site", entity: "panel", site: "knob" },
    effector: { type: "hand", side: "right", surface: "grip" },
    mechanism: { type: "turn", angle: 90 },
    reach: pace,
    gripClosed: 0.14,
    stroke: 0.6,
    relax: 0.35,
  });
  const phases = driven.binding?.timing?.phases ?? [];
  assert.equal(typeof phases[0]?.length, "object");
  assert.equal(typeof phases[0]?.length === "object" && phases[0].length.type, "transport");
  assert.deepEqual(typeof phases[0]?.length === "object" && "pace" in phases[0].length ? phases[0].length.pace : undefined, pace);
  assert.equal(phases[1]?.length, 0.14);
  assert.equal(phases[2]?.length, 0.6);
  assert.equal(phases[3]?.length, 0.35);

  const inserted = AutoMovieMotionHumanAffordance.operate({
    type: "insert",
    prop: "pin",
    tip: "tip",
    depth: 0.04,
    side: "right",
    socket: { type: "site", entity: "block", site: "socket" },
    outcome: { type: "withdraw" },
    reach: 0.4,
    cycleSeconds: 0.5,
    relax: 0.3,
  });
  const insertPhases = inserted.binding?.timing?.phases ?? [];
  assert.equal(insertPhases[0]?.length, 0.4);
  const op = insertPhases[1]?.length;
  assert.ok(typeof op === "object" && op.type === "operation" && op.operation.type === "of");
  assert.equal(op.operation.props.cycleSeconds, 0.5);
  assert.equal(insertPhases[2]?.length, 0.3);
});
