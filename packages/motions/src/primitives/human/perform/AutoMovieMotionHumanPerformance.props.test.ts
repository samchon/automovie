import type {
  IAutoMovieAffordance,
  IAutoMovieCompilerLocation,
  IAutoMovieMotionKinematicWindow,
  IAutoMovieMotionPerformance,
  IAutoMoviePerformanceReader,
  IAutoMovieRigidTransform,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { movementModel } from "../../../internal/test/motions/entity/playMovement";
import { motionSession, readPerformance } from "../../../internal/test/motions/humanPerformance";
import { movementRig } from "../../../internal/test/motions/movementRig";
import { placedRig } from "../../../internal/test/motions/placedRig";

const location: IAutoMovieCompilerLocation = {
  file: "packages/motions/src/primitives/human/perform/AutoMovieMotionHumanPerformance.props.test.ts",
  line: 42,
  column: 49,
};

function anchor(id: string) {
  const affordance: IAutoMovieAffordance = {
    id,
    kind: "handle",
    frame: {
      translation: { x: 0, y: 1, z: 0 },
      rotation: { x: 0, y: 1, z: 0, w: 0 },
      scale: { x: 1, y: 1, z: 1 },
    },
    extent: null,
  };
  return movementModel(movementRig.entity(id, [
    movementRig.bone("frame", null, movementRig.ORIGIN.position, { type: "fixed" }),
  ], { sites: [{ id, link: "frame", affordance }] }));
}

function stage(rod: ReturnType<typeof anchor>): IAutoMovieMotionPerformance {
  const bob = anchor("hook");
  const frame: IAutoMovieRigidTransform = movementRig.ORIGIN;
  return {
    type: "performance", id: "prop-readers", location,
    performers: [placedRig(location, "observer", rod, 1)],
    props: [
      {
        id: "marker", location,
        frame: { position: { x: 1, y: 0, z: 0 }, rotation: frame.rotation },
        points: { tip: { point: { x: 0, y: 1, z: 0 }, normal: { x: 0, y: 1, z: 0 } } },
      },
      {
        id: "rod", location, subject: rod.reference, frame, points: {},
        tethers: [{
          id: "line", from: "tip", to: { prop: "bob", point: "hook" },
          length: { kind: "free", metres: 3 },
        }],
      },
      {
        id: "bob", location, subject: bob.declaration, points: {},
        frame: { position: { x: 2, y: 0, z: 0 }, rotation: frame.rotation },
      },
    ],
  };
}

test("a normal gives an aim while only a framed site supplies roll", (): void => {
  const compiler = motionSession();
  const rod = anchor("tip");
  const source = stage(rod);
  const submitted = compiler.replace([rod.declaration]);
  if (!submitted.success) assert.fail(JSON.stringify(submitted.errors));
  const prepared = compiler.motion.author.prepare(source);
  if (!prepared.success) assert.fail(JSON.stringify(prepared.errors));
  const reader = prepared.value;
  const instant = { filmSecond: 0.25 };
  const placed = reader.aim("observer", { kind: "prop", subject: "marker", point: "tip" }, instant);
  if (!placed.success) assert.fail(JSON.stringify(placed.errors));
  assert.deepEqual(placed.value.point, { x: 1, y: 1, z: 0 });
  assert.deepEqual(placed.value.normal, { x: 0, y: 1, z: 0 });
  const missing = reader.aim("observer", { kind: "prop", subject: "marker", point: "absent" }, instant);
  assert.ok(!missing.success);
  assert.equal(missing.value, null);
  assert.equal(missing.errors[0]?.axis, "point");
  const unoriented = reader.prop("marker", instant, "tip");
  assert.ok(!unoriented.success);
  assert.equal(unoriented.value, null);
  const oriented = reader.prop("bob", instant, "hook");
  if (!oriented.success) assert.fail(JSON.stringify(oriented.errors));
  assert.deepEqual(oriented.value.position, { x: 2, y: 1, z: 0 });
  assert.equal(Math.abs(oriented.value.rotation.y), 1);
});

test("an empty performer selection preserves prop frames and tether sag", (): void => {
  const compiler = motionSession();
  const rod = anchor("tip");
  const source = stage(rod);
  const submitted = compiler.replace([rod.declaration]);
  if (!submitted.success) assert.fail(JSON.stringify(submitted.errors));
  const prepared = compiler.motion.author.prepare(source, { performers: [] });
  if (!prepared.success) assert.fail(JSON.stringify(prepared.errors));
  const reader = prepared.value;
  const instant = { filmSecond: 0.5 };
  const sample = reader.read(instant);
  if (!sample.success) assert.fail(JSON.stringify(sample.errors));
  assert.deepEqual(sample.value.performers, []);
  assert.deepEqual(reader.prop("marker", instant).value, source.props![0]!.frame);
  const tether = reader.tether("rod", "line", instant);
  if (!tether.success) assert.fail(JSON.stringify(tether.errors));
  const span = tether.value;
  assert.equal(span.length, 3);
  assert.equal(span.taut, false);
  assert.ok(span.points.length > 2);
  assert.ok(Math.abs(span.from.x - 0) < 1e-9 && Math.abs(span.from.y - 1) < 1e-9);
  assert.ok(Math.abs(span.to.x - 2) < 1e-9 && Math.abs(span.to.y - 1) < 1e-9);
  assert.ok(span.points.slice(1, -1).some((point) => point.y < 1));
  const absent = reader.tether("rod", "absent", instant);
  assert.ok(!absent.success);
  assert.equal(absent.value, null);
  assert.deepEqual(reader.tether("rod", "line", instant), tether);
});

test("the dial turns at its keyed rate and holds its final angle", (): void => {
  const compiler = motionSession();
  const model = movementModel(movementRig.on("dial", {
    turn: movementRig.revolute({ x: 0, y: 0, z: 1 }, 0, 45),
  }));
  const submitted = compiler.replace([model.declaration]);
  if (!submitted.success) assert.fail(JSON.stringify(submitted.errors));
  const dial = placedRig(location, "indicator", model, 2);
  const prepared = compiler.motion.author.prepare({
    id: "reading", type: "performance", location,
    performers: [{
      ...dial,
      actions: [{
        ...dial.actions[0]!,
        bindings: [{
          type: "movement", name: "rig",
          value: {
            type: "entity", model: model.reference, start: 0, end: 2,
            travels: [{
              type: "track", link: "turn",
              profile: { type: "linear", start: 0, end: 1, from: 0, to: 45 },
            }],
          },
        }],
      }],
    }],
  });
  if (!prepared.success) assert.fail(JSON.stringify(prepared.errors));
  for (const [second, degrees] of [[0, 0], [0.5, 22.5], [2, 45]] as const) {
    const sample: IAutoMoviePerformanceReader.ISample = readPerformance(prepared.value, second);
    const subject = sample.performers[0]!;
    const dialTravel = subject.travel.find(({ joint }) => joint === "turn");
    assert.equal(dialTravel?.unit, "deg");
    assert.equal(dialTravel?.value, degrees);
  }
});

test("retains only completed kinematic windows on the prepared performance", (): void => {
  const compiler = motionSession();
  const model = movementModel(movementRig.door());
  const submitted = compiler.replace([model.declaration]);
  if (!submitted.success) assert.fail(JSON.stringify(submitted.errors));
  const source: IAutoMovieMotionPerformance = {
    type: "performance",
    id: "kinematic-window",
    location,
    performers: [placedRig(
      location,
      "door", model, 0.5,
    )],
  };
  const original = compiler.motion.author.prepare(source);
  if (!original.success) assert.fail(JSON.stringify(original.errors));
  const window: IAutoMovieMotionKinematicWindow = { kind: "kinematic", start: 0, end: 1 / 30 };
  const baked = compiler.motion.author.prepare({ ...source, simulations: [window] });
  if (!baked.success) assert.fail(JSON.stringify(baked.errors));
  assert.deepEqual(baked.value.simulations, [{ window, duration: window.end - window.start }]);
  const repeated = compiler.motion.author.prepare({ ...source, simulations: [window] });
  if (!repeated.success) assert.fail(JSON.stringify(repeated.errors));
  assert.deepEqual(repeated.value.simulations, baked.value.simulations);
  const refused = compiler.motion.author.prepare({
    ...source, simulations: [{ ...window, end: original.value.interval.end + 1 }],
  });
  assert.ok(!refused.success);
  assert.ok(refused.errors.some((error) => error.path.includes("window") || error.segments.includes("simulations")));
  assert.deepEqual(refused.value?.simulations ?? [], []);
  assert.deepEqual(original.value.simulations, []);
});

test("a fixed marker retains the same carry offset on both sides of a refused frame read", () => {
  const compiler = motionSession();
  const rod = anchor("tip");
  const submitted = compiler.replace([rod.declaration]);
  if (!submitted.success) assert.fail(JSON.stringify(submitted.errors));
  const source = stage(rod);
  const prepared = compiler.motion.author.prepare(source);
  if (!prepared.success) assert.fail(JSON.stringify(prepared.errors));
  const reader = prepared.value;
  const first = { type: "root", entity: "marker" } as const;
  const second = { type: "root", entity: "observer" } as const;
  const at = {
    interval: { start: 0.015, end: 0.153 },
    rate: { numerator: 24, denominator: 1 },
  };
  const carry = compiler.motion.audit.compareFrames(reader, { first, second, measure: "drift", at });
  if (!carry.success) assert.fail(JSON.stringify(carry.errors));
  assert.deepEqual(carry.value, { value: 0, filmSecond: at.interval.start });
  const absent = compiler.motion.audit.compareFrames(reader, {
    first: { type: "root", entity: "missing" }, second, measure: "distance", at,
  });
  assert.equal(absent.success, false);
  const separation = compiler.motion.audit.compareFrames(reader, {
    first, second, measure: "distance", at,
  });
  if (!separation.success) assert.fail(JSON.stringify(separation.errors));
  assert.deepEqual(separation.value, { value: 1, filmSecond: at.interval.start });
  const tilt = compiler.motion.audit.compareFrames(reader, {
    first, second: {
      type: "world",
      transform: { position: movementRig.ORIGIN.position, rotation: { x: 1, y: 0, z: 0, w: 0 } },
    },
    measure: "tilt", at: { filmSecond: 1 },
  });
  if (!tilt.success) assert.fail(JSON.stringify(tilt.errors));
  assert.equal(tilt.value.value, 180);
});
