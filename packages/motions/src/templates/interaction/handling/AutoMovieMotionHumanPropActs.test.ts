import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieMotionHumanPropActs as Props } from "./AutoMovieMotionHumanPropActs";

test("opening a grip inherits hand velocity while loosing an arrow adds speed on its line", () => {
  const timing = { hand: "right", before: 0.2, after: 0.7 } as const;
  const drop = Props.release({ ...timing, prop: "cup" });
  const released = drop.binding?.groups?.release?.[0];
  assert.ok(released?.type === "custodyLaunch");
  assert.deepEqual(released.props.aim, { type: "inherit" });
  assert.equal(released.props.time, "open");
  const launch = { prop: "arrow", from: "nock", to: "tip", speed: 40 };
  const loose = Props.release({ ...timing, launch }).binding?.groups?.release;
  assert.equal(loose?.length, 1);
  assert.ok(loose?.[0]?.type === "custodyLoose");
  assert.deepEqual(loose[0].props, { ...launch, side: "right", time: "open" });
});

test("a stationary press applies the declared force for the dwell without moving the feet", () => {
  const { binding } = Props.pushPull({
    prop: "sled", force: 60, way: "push", moves: false, duration: 2, set: 0.5, recover: 0.3,
  });
  assert.equal(binding?.operands?.travel, undefined);
  const load = binding?.operands?.load;
  assert.ok(load?.type === "custodyPush");
  assert.equal(load.props.contact, "palm");
  assert.deepEqual(load.props.resistance, { type: "force", newtons: 60 });
  assert.equal(binding?.timing?.phases[1]?.length, 2);
  const lean = binding?.operands?.lean;
  assert.ok(lean?.type === "trunkLean");
  assert.deepEqual(lean.props.toward, { type: "heading", azimuth: 0 });
  assert.deepEqual(lean.props.angle, { type: "force", newtons: 60, share: 1 });
});

test("a pull faces the load on a backwards route with independently authored steps", () => {
  const steps = { lead: "right", length: 0.3, period: 0.7, swing: 0.65, lift: 0.05 } as const;
  const { binding } = Props.pushPull({
    prop: "sled", force: 400, way: "pull", to: { x: 0, y: 0, z: -2 }, steps, set: 0.4, recover: 0.5,
  });
  const travel = binding?.operands?.travel;
  assert.ok(travel?.type === "travel");
  assert.equal(travel.props.facing, "entry");
  assert.equal(travel.props.steps, steps);
  assert.equal(travel.props.end, "release");
  // The body hangs back from the load by what 400 N are to its weight.
  const lean = binding?.operands?.lean;
  assert.ok(lean?.type === "trunkLean");
  assert.deepEqual(lean.props.toward, { type: "heading", azimuth: 180 });
  assert.deepEqual(lean.props.angle, { type: "force", newtons: 400, share: 1 });
});
