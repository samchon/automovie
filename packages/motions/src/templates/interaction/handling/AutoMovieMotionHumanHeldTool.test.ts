import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieMotionHumanHeldTool as HeldTool } from "./AutoMovieMotionHumanHeldTool";

test("the pen reaches each mark at its own authored second before lifting", () => {
  const ready = { x: -0.035, y: 0.025, z: 0.025 };
  const lifted = { x: 0.007, y: 0.018, z: -0.018 };
  const { binding } = HeldTool.write({
    tool: "pen", tip: "face", side: "right",
    surface: { type: "site", entity: "paper", site: "sheet" },
    ready, lifted, approach: 0.2, lift: 0.25, first: { x: ready.x, z: ready.z },
    segments: [
      { point: { x: -0.015, z: 0.02 }, seconds: 0.23 },
      { point: { x: lifted.x, z: lifted.z }, seconds: 0.32 },
    ],
  });
  const stroke = binding?.operands?.stroke;
  assert.ok(stroke?.type === "traceAlong" && stroke.props.path.type === "polyline");
  assert.deepEqual(stroke.props.path.points, [
    ready, { ...ready, y: 0 }, { x: -0.015, y: 0, z: 0.02 }, { ...lifted, y: 0 }, lifted,
  ]);
  assert.deepEqual(stroke.props.touch, ["strokeStart", "strokeEnd"]);
  assert.equal(stroke.props.contact, undefined);
  assert.deepEqual(stroke.props.times, ["start", "strokeStart", "vertex1", "strokeEnd", "end"]);
  assert.deepEqual(binding?.timing?.phases.map((phase) => phase.length), [0.2, 0.23, 0.32, 0.25]);
});

test("a lever stays in its working pose through the digit's return", () => {
  const pose = { position: { x: 0, y: 0, z: 0.1 }, rotation: { x: 0, y: 0, z: 0, w: 1 } };
  const { binding } = HeldTool.workHeld({
    tool: "lever", side: "left", by: { digit: "index", site: "trigger" },
    squeeze: 0.2, dwell: 0.3, release: 0.4,
    position: { frame: { type: "root" }, pose, seconds: 0.5, recourse: [] },
  });
  const [move, drive] = binding?.groups?.operation ?? [];
  assert.ok(move?.type === "custodyMove" && drive?.type === "handDriveHeld");
  assert.equal(move.props.path[1]?.time, drive.props.start);
  assert.equal(move.props.path[2]?.time, drive.props.end);
  assert.equal(move.props.path[2]?.pose, pose);
  assert.deepEqual(move.props.recourse, []);
  assert.equal(drive.props.holdEnd, "release");
});
