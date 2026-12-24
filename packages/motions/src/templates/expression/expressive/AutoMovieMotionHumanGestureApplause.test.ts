import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieMotionHumanGestureApplause as Applause } from "./AutoMovieMotionHumanGestureApplause";

const beats = { approach: 0.35, retract: 0.35, hold: 0.35, count: 2, drop: 0.18, drive: 0.17 };

test("a cheer without a dip or a hop leaves the body on the supports it enters with", () => {
  const { law, binding } = Applause.cheer(beats);
  assert.ok(law.type === "human");
  assert.equal(law.base?.type, "entered");
  assert.equal(binding?.operands?.support, undefined);
});

test("a cheer sinks by its dip at each drop and rises at each pump", () => {
  const base = Applause.cheer({ ...beats, dip: 0.05 }).binding?.operands?.support;
  assert.ok(base?.type === "footwork");
  assert.deepEqual(base.props.steps, []);
  assert.deepEqual(base.props.sink, [
    { time: "raised", depth: 0 },
    { time: "drop1", depth: 0.05 }, { time: "pump1", depth: 0 },
    { time: "drop2", depth: 0.05 }, { time: "pump2", depth: 0 },
  ]);
});

test("a cheer with a hop leaves the floor at the first pump", () => {
  const base = Applause.cheer({ ...beats, hop: { apex: 0.08, recover: 0.35 } }).binding?.operands?.support;
  assert.ok(base?.type === "flightTakeoff");
  assert.equal(base.props.time, "pump1");
  assert.equal(base.props.feet, "both");
});

test("a cheer with a hop dips again with each drop after the landing", () => {
  const work = Applause.cheer({ ...beats, count: 3, dip: 0.05, hop: { apex: 0.08, recover: 0.35 } }).binding?.groups?.work ?? [];
  assert.deepEqual(work.flatMap((part) => part.type === "trunkCrouch" ? [part.props] : []), [
    {
      start: "landedLeave", end: "pump2", rise: { start: "landedLeave", end: "drop2" }, fall: { start: "drop2", end: "pump2" },
      depth: 0.05, pitch: 0,
    },
    {
      start: "pump2", end: "pump3", rise: { start: "pump2", end: "drop3" }, fall: { start: "drop3", end: "pump3" },
      depth: 0.05, pitch: 0,
    },
  ]);
});
