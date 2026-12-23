import assert from "node:assert/strict";
import { test } from "vitest";

import { here } from "../../internal/test/here";
import { AutoMovieMotionHumanChain as Chain } from "../../primitives/human/chain/AutoMovieMotionHumanChain";
import { AutoMovieMotionHumanScene as Scene } from "./AutoMovieMotionHumanScene";

const location = here();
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
    ride: { on: "bike", seat: "seat", posture: "astride", duration: 6,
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
  assert.equal(seat.props.posture, "astride");
  assert.equal(actor.binding?.groups?.grips?.length, 1);
});

test("a prop goes from the hand into the named receiver, by way of a stated walk", () => {
  const track = (walk?: { to: { x: number; y: number; z: number } }) => Scene.clearAway(Chain.subject("a"), {
    location, prop: "lamp", handle: "neck", hand: "left", lift: 0.05,
    ...(walk === undefined ? {} : { walk }),
    deposit: { type: "receptacle", onto: { prop: "shelf", point: "top" } },
    putDown: { releaseSeconds: 0.1, setback: 0.05, retreat: 0.05 },
  });
  assert.deepEqual(track().actions.map(({ id }) => id), ["pickUp", "putDown"]);
  assert.deepEqual(track({ to: { x: 0, y: 0, z: 2 } }).actions.map(({ id }) => id), ["pickUp", "walk", "putDown"]);
});

test("only the answer to the cue waits, and a pat follows the approach", () => {
  const cue = { type: "cue", track: "music", event: "chord", index: 2 } as const;
  const target = { type: "site", entity: "horse", site: "withers" } as const;
  const pat = { hand: "left", above: target, count: 1, cycleSeconds: 0.5, hold: 0.2 } as const;
  const starts = (touch: boolean) => Scene.approachOnCue(Chain.subject("a"), {
    location, prop: "horse", site: "withers", cue, gap: 0.4, ...(touch ? { touch, pat } : { touch }),
  }).actions.map(({ id, at }) => [id, at]);
  assert.deepEqual(starts(false), [["approach", cue]]);
  assert.deepEqual(starts(true), [["approach", cue], ["touch", undefined]]);
});
