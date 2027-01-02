import { AutoMovieCompiler } from "@automovie/compiler";
import type { IAutoMovieModelProducts } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { exportSedan } from "./exportSedan.ts";
import { sdkDrive } from "./sdkDrive.ts";
import { traverseRope } from "./traverseRope.ts";

const SPINS = ["frontLeftSpin", "frontRightSpin", "rearLeftSpin", "rearRightSpin"] as const;

test("the sedan keeps the four public spin controls through an edit and undo", () => {
  using compiler = new AutoMovieCompiler();
  const car = exportSedan();
  assert.ok(compiler.parts.replace([car]).success);
  const prepared = compiler.parts.prepare(car.id, { ports: [], controls: SPINS });
  assert.ok(prepared.success);
  try {
    for (const angle of [0, 30, 0]) {
      const pose = prepared.value.pose(angle === 0 ? {} : { frontLeftSpin: angle, rearLeftSpin: angle });
      assert.ok(pose.success);
      assert.deepEqual(Object.keys(pose.value.values).sort(), SPINS);
      assert.deepEqual(SPINS.map((name) => pose.value.values[name]), [angle, 0, angle, 0]);
    }
  } finally {
    prepared.value.close();
  }
});

test("the sedan publishes named road bands on the drawn assembly's turning links", () => {
  using compiler = new AutoMovieCompiler();
  const bands = compiler.model.product(exportSedan(), { type: "rollingBands" });
  assert.ok(bands.success);
  assert.deepEqual(Object.keys(bands.value).sort(), SPINS.map((name) => name + "Road"));
  for (const spin of SPINS) {
    const band: IAutoMovieModelProducts.IRollingBand = bands.value[spin + "Road"]!;
    assert.equal(band.link, "drawn:" + spin);
    assert.equal(band.joint, "drawn:" + spin);
    assert.ok(Math.abs(band.radius - 0.316) <= 1e-12, spin);
  }
});

test("the sedan rolls each tread on the floor under the requested body name", () => {
  const compiler = new AutoMovieCompiler();
  try {
    const car = exportSedan();
    assert.equal(car.root.seed, 42);
    // The public controls forward the inner joints. The rig names the
    // single tread on each wheel by its owning link, including its scope.
    const spins = SPINS.map((name) => "drawn:" + name);
    const first = sdkDrive(compiler, car, "car-0");
    assert.deepEqual(first.wheels.map(({ spin }) => spin).sort(), spins);
    for (const wheel of first.wheels)
      assert.ok(Math.abs(wheel.radius - 0.632 / 2) <= 1e-12, wheel.spin);
    assert.throws(() => sdkDrive(compiler, traverseRope(0.015), "other"), /^Error: rope has no wheels\.$/u);
    const next = sdkDrive(compiler, car, "car-1");
    assert.deepEqual(next.wheels, first.wheels);
    for (const [body, drive] of [["car-0", first], ["car-1", next]] as const) {
      assert.equal(drive.rolls.length, 4);
      assert.deepEqual(drive.rolls.map((group) => group.id).sort(), spins.map((spin) => body + " " + spin + " rolls"));
      for (const [index, group] of drive.rolls.entries()) {
        const spin = drive.wheels[index]!.spin;
        assert.equal(group.id, body + " " + spin + " rolls");
        const way = group.statements.find((statement) => statement.id === "way");
        assert.ok(way?.type === "group");
        assert.equal(way.statements.length, 1);
        const relation = way.statements[0]!;
        assert.ok(relation.type === "relation");
        assert.equal(relation.meet, "surfaces");
        assert.deepEqual(relation.a, { type: "body", body: "floor", frame: "top" });
        assert.deepEqual(relation.b, { type: "body", body, frame: spin + "#tread" });
      }
    }
    assert.deepEqual(sdkDrive(compiler, car, "car-0"), first);
  } finally {
    compiler.close();
  }
});
