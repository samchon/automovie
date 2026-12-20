import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieMotionHumanMartialArt as Forms } from "./AutoMovieMotionHumanMartialArt";

const step: Forms.IStep = {
  lead: "left", target: { type: "site", entity: "floor", site: "lead" },
  shift: 0.35, enter: 0.45, lift: 0.06, exit: 0.5, settle: 0.3,
  ready: { posture: { trunk: { pitch: 4 } } },
};

test("choku-zuki alternates the entire punch and withdrawal posture from the right", () => {
  const left = { posture: { trunk: { yaw: -10 } } };
  const right = { posture: { trunk: { yaw: 10 } } };
  const { binding } = Forms.martialArt({
    ...step, kind: "chokuZuki", count: 3, extend: 0.15, pause: 0.25, left, right,
  });
  const stance = binding?.operands?.stance;
  assert.ok(stance?.type === "support" && stance.props.contacts);
  const strokes = stance.props.keys?.filter((key) => key.time.startsWith("stroke"));
  assert.deepEqual(strokes?.map((key) => key.posture), [right.posture, left.posture, right.posture]);
  assert.equal(stance.props.contacts[2]?.target, step.target);
  assert.equal(stance.props.contacts[2]?.end, "relax");
  assert.deepEqual(stance.props.contacts[3]?.target, { type: "site", site: "soleLeft" });
  assert.deepEqual(binding?.timing?.phases.map((phase) => phase.name), [
    "shift", "step", "ready", "stroke1", "draw1", "stroke2", "draw2", "stroke3", "relax", "returned",
  ]);
});

test("a tai chi push keeps both palms open across the forward and returning weight shifts", () => {
  const { binding } = Forms.martialArt({
    ...step, kind: "taiChiPush", push: 3, draw: 2.8, extended: { posture: { trunk: { pitch: 8 } } },
  });
  assert.deepEqual(binding?.timing?.phases.slice(2, 4), [
    { name: "ready", length: 3 }, { name: "stroke", length: 2.8 },
  ]);
  assert.deepEqual(binding?.groups?.hands?.map((part) =>
    part.type === "handShape" && part.props.shape), ["flat", "flat"]);
});
