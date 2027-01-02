import assert from "node:assert/strict";
import { test } from "vitest";

import type { IImpactResidual } from "./IImpactResidual";
import { resolveRounds } from "./resolveRounds";
import { STILL } from "./STILL";
import { prepareContact } from "./prepareContact";

/** Dimensionless simultaneous-impact round cap (`resolveRounds.ts:17`). */
const ROUNDS: number = 10;

test("resolveRounds counts inverse reads and preserves complementarity at two scales", () => {
  const raw = Float64Array.of(
    1, 0, 0, 0,
    0, 1, 0, 0,
    0, 0, 0.25, 0.25,
    0, 0, 0.25, 1,
  );
  const law = { restitution: 0, stated: true, friction: 0.5 };
  for (const scale of [0.125, 1]) {
    let reads = 0;
    const inverse = new Proxy(raw, {
      get(target, key) {
        if (typeof key === "string" && /^\d+$/u.test(key)) ++reads;
        return Reflect.get(target, key, target);
      },
    });
    const slide = prepareContact(0, Float64Array.of(1, 0, 0, 0, 1, 0, 0, 0, 0.25), 0, law);
    const stop = prepareContact(3, Float64Array.of(1), 0, { ...law, friction: 0 });
    const speeds = Float64Array.of(-2 * scale, -2 * scale, 0, -scale);
    const pushes = new Float64Array(4);
    const residual: IImpactResidual = { max: 0 };
    const rest = resolveRounds(
      { rows: [], inverse, speeds, scales: Float64Array.of(2 * scale, 2 * scale, 0, scale) },
      [slide, stop], pushes, residual,
    );
    assert.equal(rest, 0);
    assert.equal(residual.max, 0);
    assert.ok(reads > 0 && reads <= ROUNDS * 4 * 4 * 4, `reads=${reads}`);
    assert.ok(Math.abs(speeds[0]!) <= 2 * scale * STILL);
    assert.ok(Math.abs(speeds[3]!) <= scale * STILL);
    const x = pushes[1]! / scale;
    const z = pushes[2]! / scale;
    assert.ok(Math.abs(Math.hypot(x, z) - 1) <= 2 * STILL);
    assert.ok(Math.abs(x * speeds[2]! - z * speeds[1]!) <= 4 * scale * STILL);
    assert.ok(x * speeds[1]! + z * speeds[2]! < 0);
    // Independent complementarity: nonnegative normal push, nonnegative separation,
    // and a positive push leaves no approach above STILL.
    const normal = pushes[0]!;
    assert.ok(normal >= 0);
    assert.ok(speeds[0]! >= -2 * scale * STILL);
    if (normal > 0) assert.ok(Math.abs(speeds[0]!) <= 2 * scale * STILL);
    assert.ok(Math.abs(normal * speeds[0]!) <= 2 * scale * scale * STILL);
  }
});

test("opposing non-answering contacts report the independent remaining approach share", () => {
  const inverse = Float64Array.of(1, -1, -1, 1);
  const law = { restitution: 0, stated: true, friction: 0 };
  const contacts = [
    prepareContact(0, Float64Array.of(1), 0, law),
    prepareContact(1, Float64Array.of(1), 0, law),
  ];
  for (const scale of [1, 1e-3]) for (const reverse of [false, true]) {
    const speeds = Float64Array.of(-scale, -scale);
    const scales = Float64Array.of(scale, scale);
    const pushes = new Float64Array(2);
    const residual: IImpactResidual = { max: 0 };
    const rest = resolveRounds({ rows: [], inverse, speeds, scales },
      reverse ? [...contacts].reverse() : contacts, pushes, residual);
    // A unit mass gains the signed difference of the two impulses.
    // The walls each keep their initial speed, regardless of solver scaling.
    const velocity = pushes[0]! - pushes[1]!;
    const independent = 1 + Math.abs(velocity) / scale;
    assert.deepEqual(scales, Float64Array.of(scale, scale));
    assert.deepEqual(speeds, Float64Array.of(velocity - scale, -velocity - scale));
    assert.ok(Math.abs(rest - Math.max(...speeds.map((speed, row) => -speed / scales[row]!))) <= 1e-12);
    assert.ok(rest > 1 / 1000, `rest=${rest}`);
    assert.ok(Math.abs(rest - independent) <= 1e-12, `rest=${rest}, independent=${independent}`);
    assert.ok(pushes.every((value) => Number.isFinite(value)));
  }
});

test("STILL threshold separates the inactive branch from active inverse reads at two scales", () => {
  for (const scale of [1e-3, 1]) {
    const run = (approach: number) => {
      let reads = 0;
      const raw = Float64Array.of(1);
      const inverse = new Proxy(raw, {
        get(target, key) {
          if (typeof key === "string" && /^\d+$/u.test(key)) ++reads;
          return Reflect.get(target, key, target);
        },
      });
      const contact = prepareContact(0, raw, 0, { restitution: 0, stated: true, friction: 0 });
      const speeds = Float64Array.of(approach);
      const pushes = new Float64Array(1);
      const residual: IImpactResidual = { max: 0 };
      const rest = resolveRounds(
        { rows: [], inverse, speeds, scales: Float64Array.of(scale) },
        [contact], pushes, residual,
      );
      return { reads, pushes, speeds, rest, residual };
    };
    // Inside STILL (approach share below STILL) no contact is active and no inverse entry is read.
    const inside = run(-0.5 * STILL * scale);
    assert.equal(inside.reads, 0);
    assert.equal(inside.pushes[0], 0);
    assert.equal(inside.rest, 0);
    // Outside STILL the contact pushes and reads the inverse.
    const outside = run(-2 * STILL * scale);
    assert.ok(outside.reads > 0);
    assert.ok(outside.pushes[0]! > 0);
    assert.ok(outside.speeds[0]! >= -STILL * scale);
    assert.ok(Math.abs(outside.pushes[0]! * outside.speeds[0]!) <= scale * STILL * scale * STILL);
  }
});
