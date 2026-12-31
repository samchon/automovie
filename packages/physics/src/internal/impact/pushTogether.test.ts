import assert from "node:assert/strict";
import { test } from "vitest";

import type { IImpactAim } from "./IImpactAim";
import type { IImpactResidual } from "./IImpactResidual";
import { STILL } from "./STILL";
import { prepareContact } from "./prepareContact";
import { pushTogether } from "./pushTogether";

test("a warm start with balanced opposing loads still reports an impossible closure", () => {
  const aims: IImpactAim[] = [0, 1].map((row) => ({
    contact: prepareContact(row, Float64Array.of(1), 0, {
      restitution: 0, friction: 0, stated: false,
    }),
    aim: 0, fixed: null,
  }));
  for (const load of [2 ** 32, 2 ** 54]) {
    const residual: IImpactResidual = { max: 0 };
    const speeds = Float64Array.of(-1, -1);
    const result = pushTogether({
      rows: [], inverse: Float64Array.of(1, -1, -1, 1),
      speeds, scales: Float64Array.of(1, 1),
    }, aims, residual, { pushes: Float64Array.of(load, load), speeds });
    assert.ok(residual.max > STILL, JSON.stringify({ load, result, residual }));
    assert.ok(Math.min(...result.speeds) <= -1);
  }
});

test("opposed impulses cannot hide a closing speed by growing together", () => {
  const aims: IImpactAim[] = [0, 1].map((row) => ({
    contact: prepareContact(row, Float64Array.of(1), 0, {
      restitution: 0, friction: 0, stated: false,
    }),
    aim: 0,
    fixed: null,
  }));
  for (const speed of [1, 1 / 1024, 1024])
    for (const coupling of [-1, -0.999]) {
      const scales = Float64Array.of(speed, speed);
      const residual: IImpactResidual = { max: 0 };
      const result = pushTogether({
        rows: [],
        inverse: Float64Array.of(1, coupling, coupling, 1),
        speeds: Float64Array.of(-speed, -speed),
        scales,
      }, aims, residual);
      if (coupling === -1) {
        // Opposite rows preserve the sum of both normal speeds, so at least one still closes.
        assert.ok(residual.max > STILL, JSON.stringify({ speed, scales, result, residual }));
        assert.ok(Math.min(...result.speeds) <= -speed);
      } else {
        assert.equal(residual.max, 0);
        for (const impulse of result.pushes)
          assert.ok(Math.abs(impulse * (1 + coupling) / speed - 1) <= STILL);
      }
    }
});

test("small driven impulses that add up on a shared contact still receive a coupled solve", (): void => {
  const inverse: Float64Array = Float64Array.of(
    1, 0.5, 0.5, 0.5,
    0.5, 1, 0, 0,
    0.5, 0, 1, 0,
    0.5, 0, 0, 1,
  );
  const aims: IImpactAim[] = [0, 1, 2, 3].map((row) => ({
    contact: prepareContact(row, Float64Array.of(1), 0, {
      restitution: 0, friction: 0, stated: true,
    }),
    aim: 0,
    fixed: null,
  }));
  const drive: number = 0.875 * STILL;
  const begin: Float64Array = Float64Array.of(0, -drive, -drive, -drive);
  const residual: IImpactResidual = { max: 0 };
  const result = pushTogether(
    {
      rows: [], inverse,
      speeds: Float64Array.of(-0.125, -0.0625 - drive, -0.0625 - drive, -0.0625 - drive),
      scales: new Float64Array(4).fill(1),
    },
    aims, residual, { pushes: Float64Array.of(0.125, 0, 0, 0), speeds: begin },
  );
  assert.equal(residual.max, 0);
  for (const speed of result.speeds) assert.ok(Math.abs(speed) <= STILL);
  // The three equal secondary loads each gain four times their driving speed.
  assert.ok(Math.abs(result.pushes[0]! - (0.125 - 6 * drive)) <= STILL);
  for (const row of [1, 2, 3])
    assert.ok(Math.abs(result.pushes[row]! - 4 * drive) <= STILL);
});

test("an anisotropic disk carries the same friction and normal load across impulse scales", (): void => {
  for (const coupling of [0, 0.25]) {
    const inverse: Float64Array = Float64Array.of(
      1, coupling, 0,
      coupling, 2, 0,
      0, 0, 1,
    );
    const contact = prepareContact(0, inverse, 0, {
      restitution: 0, friction: 0.5, stated: true,
    });
    for (const scale of [1e-168, 1, 1e158]) {
      // A (3,4,5) triangle on the disk opposes the final slip exactly.
      const speeds: Float64Array = Float64Array.of(
        -(1 + 0.3 * coupling) * scale,
        -(0.9 + coupling) * scale,
        -0.8 * scale,
      );
      const residual: IImpactResidual = { max: 0 };
      const result = pushTogether(
        { rows: [], inverse, speeds, scales: new Float64Array(3).fill(scale) },
        [{ contact, aim: 0, fixed: null }],
        residual,
      );
      assert.equal(residual.max, 0);
      for (const [row, impulse] of [1, 0.3, 0.4].entries()) {
        assert.ok(Math.abs(result.pushes[row]! / scale - impulse) <= STILL);
        const speed: number = row === 0 ? 0 : -impulse;
        assert.ok(Math.abs(result.speeds[row]! / scale - speed) <= STILL);
      }
    }
  }
});

test("nearly redundant supports release their opposed tangential loads at the friction limit", (): void => {
  // Two contacts on landing. The first tangential directions have nearly the same mobility,
  // but their incoming speeds differ. Both cannot stick with the available normal impulses.
  const inverse = Float64Array.of(
    0.2026222072025397, -0.20933618840603285, -0.155267200357691, -0.02120878616990314, -0.2093298277388836, -0.15401103902369415,
    -0.20933618840603285, 0.42688262871659083, -0.030988774670488793, 0.1804657529392359, 0.42683429059322303, 0.028435255660040043,
    -0.155267200357691, -0.030988774670488793, 0.8709984157807343, -0.15258868069109985, -0.03088757892539371, 0.703528865542699,
    -0.02120878616990314, 0.1804657529392359, -0.15258868069109985, 0.17159003742985068, 0.18046033269538694, -0.15376753871646354,
    -0.2093298277388836, 0.42683429059322303, -0.03088757892539371, 0.18046033269538694, 0.4267860671199252, 0.028347495503189775,
    -0.15401103902369415, 0.028435255660040043, 0.703528865542699, -0.15376753871646354, 0.028347495503189775, 0.8486287725606121,
  );
  const aims: IImpactAim[] = [0, 3].map((row) => ({
    contact: prepareContact(row, Float64Array.from({ length: 9 }, (_, i) =>
      inverse[6 * (row + Math.floor(i / 3)) + row + i % 3]!), 0, { friction: 0.8, restitution: 0, stated: false }),
    aim: 0,
    fixed: null,
  }));
  for (const scale of [1, 1 / 1024, 1024]) {
    const speeds = Float64Array.of(
      -0.05977035360435285, 0.007977652321095527, -0.0038306083508228006,
      -0.05232583775465503, 0.008066360072957315, -0.010241473423695913,
    ).map((one) => scale * one);
    const residual: IImpactResidual = { max: 0 };
    const result = pushTogether({ rows: [], inverse, speeds, scales: speeds.map(Math.abs) }, aims, residual);
    assert.equal(residual.max, 0, JSON.stringify(residual));
    // Check the actual returned impulses directly against normal velocity and maximum dissipation.
    const velocity = speeds.map((one, i) =>
      result.pushes.reduce((sum, push, j) => sum + inverse[6 * i + j]! * push, one) / scale);
    let sliding: number = 0;
    for (const row of [0, 3]) {
      const radius: number = 0.8 * result.pushes[row]! / scale;
      assert.ok(radius > 0 && Math.abs(velocity[row]!) <= STILL);
      const x: number = result.pushes[row + 1]! / scale;
      const y: number = result.pushes[row + 2]! / scale;
      assert.ok(Math.hypot(x, y) <= radius + Number.EPSILON);
      const u: number = velocity[row + 1]!;
      const v: number = velocity[row + 2]!;
      const slip: number = Math.hypot(u, v);
      if (slip > STILL) {
        ++sliding;
        assert.ok(Math.hypot(x * slip + radius * u, y * slip + radius * v) <= STILL);
      }
    }
    assert.equal(sliding, 1);
  }
});

test("coplanar redundant feet with slight incompatible tangential slip reach cone equilibrium", (): void => {
  // Four coplanar feet on a 20 kg rigid body (rank-6 12x12 Delassus matrix)
  // whose stiff-joint shanks arrive with tiny non-rigid speed mismatch across feet.
  // Unregularized Newton freezes zero pivots in the nullspace; blocking steps
  // along the proximal ray must hit the friction-cone rim and converge cleanly.
  const mass: number = 20;
  const invI: readonly [number, number, number] = [1 / 0.6, 1 / 0.8, 1 / 0.3];
  const com: readonly [number, number, number] = [-0.00156, 0.4586, 0];
  const feet: readonly (readonly [number, number, number])[] = [
    [0.0984, -0.00009, 0.2688],
    [-0.1016, -0.00009, 0.2688],
    [0.0984, -0.00009, -0.2312],
    [-0.1016, -0.00009, -0.2312],
  ];
  const axes: readonly (readonly [number, number, number])[] = [
    [0, -1, 0],
    [0, 0, 1],
    [1, 0, 0],
  ];
  const size: number = 12;
  const inverse: Float64Array = new Float64Array(size * size);
  const jacobian = (foot: number, axis: number): readonly [number, number, number, number, number, number] => {
    const p = feet[foot]!;
    const a = axes[axis]!;
    const rx: number = p[0] - com[0];
    const ry: number = p[1] - com[1];
    const rz: number = p[2] - com[2];
    return [
      a[0], a[1], a[2],
      ry * a[2] - rz * a[1],
      rz * a[0] - rx * a[2],
      rx * a[1] - ry * a[0],
    ];
  };
  for (let i: number = 0; i < size; ++i) {
    const ji = jacobian(Math.floor(i / 3), i % 3);
    for (let j: number = 0; j < size; ++j) {
      const jj = jacobian(Math.floor(j / 3), j % 3);
      inverse[i * size + j] =
        (ji[0] * jj[0] + ji[1] * jj[1] + ji[2] * jj[2]) / mass +
        ji[3] * jj[3] * invI[0] +
        ji[4] * jj[4] * invI[1] +
        ji[5] * jj[5] * invI[2];
    }
  }
  const aims: IImpactAim[] = [0, 1, 2, 3].map((foot) => {
    const row: number = 3 * foot;
    const local: Float64Array = new Float64Array(9);
    for (let a: number = 0; a < 3; ++a)
      for (let b: number = 0; b < 3; ++b)
        local[a * 3 + b] = inverse[(row + a) * size + row + b]!;
    return {
      contact: prepareContact(row, local, 0, {
        restitution: 0,
        friction: 0.8,
        stated: false,
      }),
      aim: 0,
      fixed: null,
    };
  });
  const speeds: Float64Array = Float64Array.of(
    -0.44527137, 0.00182600, -0.04369534,
    -0.44494509, 0.00185211, -0.04369534,
    -0.44526213, 0.00182580, -0.04369535,
    -0.44493048, 0.00185225, -0.04369535,
  );
  const scales: Float64Array = new Float64Array(size).fill(0.45);
  const residual: IImpactResidual = { max: 0 };
  const result = pushTogether({ rows: [], inverse, speeds, scales }, aims, residual);
  assert.equal(residual.max, 0, JSON.stringify(residual));
  for (let foot: number = 0; foot < 4; ++foot) {
    const row: number = 3 * foot;
    const pn: number = result.pushes[row]!;
    const pt: number = Math.hypot(result.pushes[row + 1]!, result.pushes[row + 2]!);
    assert.ok(pn >= -STILL, `foot ${foot} tensile normal ${pn}`);
    assert.ok(pt <= 0.8 * Math.max(0, pn) + 1e-12, `foot ${foot} cone violation ${pt} > ${0.8 * pn}`);
    assert.ok(result.speeds[row]! >= -STILL, `foot ${foot} closing speed ${result.speeds[row]}`);
  }
});
