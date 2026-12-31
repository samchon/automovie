import assert from "node:assert/strict";
import { test } from "vitest";

import type { IImpactAim } from "./IImpactAim";
import type { IImpactResidual } from "./IImpactResidual";
import { STILL } from "./STILL";
import { prepareContact } from "./prepareContact";
import { resolveRounds } from "./resolveRounds";
import { stepTogether } from "./stepTogether";

test("a sliding disk turns at the new normal load when another contact pushes sideways", (): void => {
  const inverse: Float64Array = Float64Array.of(
    1, 0, 0, 0,
    0, 1, 0, 0,
    0, 0, 0.25, 0.25,
    0, 0, 0.25, 1,
  );
  const law = { restitution: 0, stated: true, friction: 0.5 };
  const slide = prepareContact(0, Float64Array.of(1, 0, 0, 0, 1, 0, 0, 0, 0.25), 0, law);
  const stop = prepareContact(3, Float64Array.of(1), 0, { ...law, friction: 0 });
  const aims: readonly IImpactAim[] = [slide, stop].map((contact) => ({
    contact, aim: 0, fixed: null,
  }));
  for (const scale of [0.125, 1, 8]) {
    const begin: Float64Array = Float64Array.of(-2 * scale, -2 * scale, 0, -scale);
    const next: Float64Array = stepTogether(inverse, aims, new Float64Array(4), begin);
    // At unit scale the radius is 1 and the slip predictor has length 2.
    // Its transverse linearization gives 5p_z + p_stop = 0. The stop
    // requires p_z + 4p_stop = 4, hence p_z = -4/19.
    const expected: number[] = [2, 1, -4 / 19, 20 / 19];
    for (const [row, value] of expected.entries())
      assert.ok(Math.abs(next[row]! / scale - value) <= STILL);

    for (const contacts of [[slide, stop], [stop, slide]]) {
      const speeds: Float64Array = begin.slice();
      const pushes: Float64Array = new Float64Array(4);
      const residual: IImpactResidual = { max: 0 };
      const rest: number = resolveRounds(
        { rows: [], inverse, speeds, scales: Float64Array.of(2 * scale, 2 * scale, 0, scale) },
        contacts, pushes, residual,
      );
      assert.equal(rest, 0);
      assert.equal(residual.max, 0);
      assert.ok(Math.abs(speeds[0]!) <= 2 * scale * STILL);
      assert.ok(Math.abs(speeds[3]!) <= scale * STILL);
      const x: number = pushes[1]! / scale;
      const z: number = pushes[2]! / scale;
      assert.ok(Math.abs(Math.sqrt(x * x + z * z) - 1) <= 2 * STILL);
      assert.ok(Math.abs(x * speeds[2]! - z * speeds[1]!) <= 4 * scale * STILL);
      assert.ok(x * speeds[1]! + z * speeds[2]! < 0);
    }
  }
});

test.each([8, 16])("damps corrections without moving an equilibrium of %i redundant contacts", (count): void => {
  const raw: Float64Array = new Float64Array(count * count).fill(1);
  let reads: number = 0;
  const inverse: Float64Array = new Proxy(raw, {
    get(target, key) {
      if (typeof key === "string" && /^\d+$/.test(key)) ++reads;
      return Reflect.get(target, key, target);
    },
  });
  const aims: IImpactAim[] = Array.from({ length: count }, (_, row) => ({
    contact: prepareContact(row, Float64Array.of(1), 0, {
      restitution: 0, friction: 0, stated: true,
    }),
    aim: 0,
    fixed: null,
  }));
  const pushes: Float64Array = new Float64Array(count).fill(1 / count);
  pushes[0] = 1.5 / count;
  pushes[1] = 0.5 / count;
  const speeds: Float64Array = new Float64Array(count);
  const proximal: Float64Array = new Float64Array(count);
  const total: Float64Array = stepTogether(inverse, aims, pushes, speeds, 1 / 16, proximal);
  assert.deepEqual(proximal, pushes);
  for (const impulse of total)
    assert.ok(Math.abs(impulse - 1 / (count + 1 / 16)) <= STILL);
  assert.ok(reads > 0 && reads <= count * count);
  const shared: number = reads;
  reads = 0;
  assert.deepEqual(stepTogether(inverse, aims, pushes, speeds, 1 / 16), total);
  assert.deepEqual(stepTogether(inverse, aims, pushes, speeds), pushes);
  assert.ok(reads > shared && reads > count * count);
});

test("the disk follows the projected load even from a tensile trial", (): void => {
  const inverse: Float64Array = Float64Array.of(1, 0, 0, 0, 2, 0, 0, 0, 1);
  const contact = prepareContact(0, inverse, 0, {
    restitution: 0, friction: 1, stated: true,
  });
  for (const load of [1, -1]) {
    const next: Float64Array = stepTogether(
      inverse, [{ contact, aim: 0, fixed: null }],
      Float64Array.of(load, 0, 1), Float64Array.of(load - 2, -6, 2),
    );
    // Both trials project to a disk of radius 2 at a predictor of length 3.
    // Turning its unit direction by dz/6 changes the rim by dz/3.
    // The transverse update therefore satisfies 1 + dz = dz/3.
    assert.ok(Math.abs(next[0]! - 2) <= STILL);
    assert.ok(Math.abs(next[1]! - 2) <= STILL);
    assert.ok(Math.abs(next[2]! + 0.5) <= STILL);
  }
});
