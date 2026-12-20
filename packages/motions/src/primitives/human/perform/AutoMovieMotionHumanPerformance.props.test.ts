import type {
  IAutoMovieAffordance,
  IAutoMovieCompilerLocation,
  IAutoMovieMotionPerformance,
  IAutoMovieRigidTransform,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { movementModel } from "../../../internal/test/motions/entity/playMovement";
import { motionSession } from "../../../internal/test/motions/humanPerformance";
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
  const prepared = compiler.motion.prepare(source);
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
  const prepared = compiler.motion.prepare(source, { performers: [] });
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
