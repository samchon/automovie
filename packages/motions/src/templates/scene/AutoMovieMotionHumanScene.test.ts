import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieMotionHumanChain as Chain } from "../../primitives/human/chain/AutoMovieMotionHumanChain";
import { AutoMovieMotionHumanStageFight as Stage } from "../activity/striking/AutoMovieMotionHumanStageFight";
import { AutoMovieMotionHumanScene as Scene } from "./AutoMovieMotionHumanScene";

const location = { file: "packages/motions/src/templates/scene/AutoMovieMotionHumanScene.test.ts", line: 17, column: 29 };
const display = {
  prop: "cup", hand: "right",
  pose: { position: { x: -0.2, y: 1.3, z: 0.4 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
  approach: 1, hold: 1, recover: 1,
} as const;

test("the listener reacts to this particular accent while the display returns to entry", () => {
  const [actor, listener] = Scene.propCueResponse(Chain.subject("a"), Chain.subject("b"), {
    anchor: "show", display, location,
    response: { type: "exit", walk: { to: { x: 0, y: 0, z: 2 } } },
  });
  assert.deepEqual(listener.actions[0]?.at, {
    type: "instant", performer: "a", anchor: "show", calls: [], iterations: [], name: "accent",
  });
  const binding = actor.actions[0]?.bindings[0];
  assert.ok(binding?.type === "human");
  const movement = binding.binding?.groups?.display?.[0];
  assert.ok(movement?.type === "moveHeld");
  assert.deepEqual(movement.held, { performer: "a", prop: "cup", side: "right", axis: "prop" });
  assert.deepEqual(movement.props.path.map(({ time }) => time), ["start", "accent", "restore", "end"]);
  assert.deepEqual(movement.props.path[1]?.pose, display.pose);
  assert.deepEqual(movement.props.path[3]?.pose, { type: "root", entity: "cup" });
});

test("a mounted display pins the overlay while the carrier keeps its own hands and feet", () => {
  const ride = Scene.mountedPropDisplay(Chain.subject("a"), {
    location, display, cue: { type: "cue", track: "music", event: "chord", index: 2 },
    ride: { on: "bike", seat: "seat", duration: 6,
      hands: { left: "leftGrip" }, feet: { left: "leftFootrest", right: "rightFootrest" } },
  });
  const [carrier, overlay] = ride.actions;
  assert.equal(overlay?.overlay, carrier?.id);
  assert.equal(overlay?.pins?.[0]?.name, "accent");
  const actor = carrier?.bindings[0];
  assert.ok(actor?.type === "human");
  const seat = actor.binding?.operands?.seat;
  assert.ok(seat?.type === "ride");
  assert.equal(seat.props.feet?.right.site, "rightFootrest");
  assert.equal(actor.binding?.groups?.grips?.length, 1);
});

test("a staged pass has no contact demand and uses the performer's hand length", () => {
  const target = { type: "site", entity: "b", site: "jawLeft" } as const;
  const play = Stage.stageSlap({ hand: "right", target, approach: 1, hold: 0.1, withdraw: 0.5 });
  const pass = play.binding?.operands?.pass;
  assert.ok(pass?.type === "reachArm");
  const stage = pass.props.stages[0];
  assert.ok(stage?.type === "goal");
  assert.equal(stage.touch, undefined);
  assert.deepEqual(stage.goal.target, { type: "proportional", of: target, y: { shares: { hand: 0.5 } } });
});
