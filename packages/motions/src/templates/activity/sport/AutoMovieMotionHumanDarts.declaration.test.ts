import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieMotionHumanDarts as Darts } from "./AutoMovieMotionHumanDarts";

test("dart launch and hand opening share the delivery key before arm recovery", () => {
  const board = { type: "site", entity: "board", site: "bull" } as const;
  const { binding } = Darts.throwDart({
    board, dart: "dart", side: "left", flight: 0.4,
    prepare: 0.6, deliver: 0.15, follow: 0.2, recover: 0.6, blend: 0.12,
    ready: { leftLowerArm: [100, 0, 0] },
    released: { leftLowerArm: [30, 0, 0] },
    followed: { leftLowerArm: [10, 0, 0] },
  });
  const [arm, dart, hand] = binding?.groups?.delivery ?? [];
  assert.ok(arm?.type === "poseKeys" && dart?.type === "custodyLaunch" && hand?.type === "handShape");
  assert.deepEqual(arm.props.channels, ["leftArm"]);
  assert.equal(arm.props.keys[2]?.time, "release");
  assert.equal(dart.props.time, arm.props.keys[2]?.time);
  assert.equal(hand.props.start, dart.props.time);
  assert.equal(hand.props.end, "relax");
  assert.deepEqual(dart.props.aim, { type: "target", target: board, duration: 0.4 });
  assert.equal(binding?.interrupts?.stand?.[0]?.window.start, "relax");
});
