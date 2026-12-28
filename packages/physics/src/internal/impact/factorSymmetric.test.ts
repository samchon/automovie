import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { IImpactAim } from "./IImpactAim";
import type { IImpactPush } from "./IImpactPush";
import type { IImpactSystem } from "./IImpactSystem";
import { factorSymmetric } from "./factorSymmetric";
import { prepareContact } from "./prepareContact";
import { pushTogether } from "./pushTogether";
import { solveSymmetric } from "./solveSymmetric";

describe("impact optimization guards (W16, R9)", (): void => {
  test("factorSymmetric drops massless and dependent rows in one pass without restarting (W16)", (): void => {
    const size: number = 6;
    // Rows 0, 1, 4 are independent SPD; row 2 is zero (massless); row 3 = row 0 + row 1 (dependent); row 5 is zero.
    const raw: Float64Array = new Float64Array(size * size);
    const setSym = (i: number, j: number, v: number): void => {
      raw[i * size + j] = v;
      raw[j * size + i] = v;
    };
    setSym(0, 0, 4);
    setSym(0, 1, 1);
    setSym(1, 1, 3);
    setSym(4, 4, 5);
    setSym(0, 4, 0.5);
    setSym(1, 4, -0.5);
    // Row 3 = row 0 + row 1 -> dependent on {0, 1}.
    for (let j: number = 0; j < size; ++j) {
      const v: number = raw[0 * size + j]! + raw[1 * size + j]!;
      setSym(3, j, v);
    }
    setSym(3, 3, raw[0]! + 2 * raw[1]! + raw[1 * size + 1]!);

    let matrixReads: number = 0;
    const counted: Float64Array = new Proxy(raw, {
      get: (target, prop) => {
        if (typeof prop === "string" && /^\d+$/.test(prop)) ++matrixReads;
        const val: unknown = Reflect.get(target, prop, target);
        return typeof val === "function" ? val.bind(target) : val;
      },
    });
    const factored = factorSymmetric(counted, size);
    assert.equal(factored.broken, -1);
    assert.deepEqual(factored.kept, [0, 1, 4]);
    assert.deepEqual(factored.dropped, [2, 3, 5]);
    assert.equal(factored.size, 3);
    // Single-pass reads each diagonal once plus strictly lower entries of kept columns (< size*(size+1)/2 = 21).
    assert.ok(matrixReads <= (size * (size + 1)) / 2, `got ${matrixReads} reads`);

    // Verify exact solve on the 3x3 kept submatrix A * x = b.
    const xTrue: readonly [number, number, number] = [1.5, -2.0, 0.75];
    const kept = factored.kept;
    const rhs: Float64Array = new Float64Array(3);
    for (let i: number = 0; i < 3; ++i)
      for (let j: number = 0; j < 3; ++j)
        rhs[i] += raw[kept[i]! * size + kept[j]!]! * xTrue[j]!;
    const solved: Float64Array = solveSymmetric(factored, rhs);
    for (let i: number = 0; i < 3; ++i)
      assert.ok(Math.abs(solved[i]! - xTrue[i]!) < 1e-12);
  });

  test("pushTogether warm-start converges to equal impulses with fewer inverse reads than cold start (R9)", (): void => {
    // 4 coupled normal-only contacts (stacked bodies: tridiagonal Delassus matrix).
    const size: number = 4;
    const rawInverse: Float64Array = new Float64Array(size * size);
    for (let i: number = 0; i < size; ++i) {
      rawInverse[i * size + i] = 2.0;
      if (i > 0) {
        rawInverse[i * size + (i - 1)] = -0.8;
        rawInverse[(i - 1) * size + i] = -0.8;
      }
    }
    const speeds: Float64Array = Float64Array.of(-2, -1.5, -1, -0.5);
    const aims: readonly IImpactAim[] = [0, 1, 2, 3].map((row) => ({
      contact: prepareContact(row, Float64Array.of(rawInverse[row * size + row]!), 0, {
        friction: 0,
        restitution: 0,
        stated: false,
      }),
      aim: 0,
      fixed: null,
    }));

    const run = (initial?: IImpactPush): { readonly result: IImpactPush; readonly reads: number } => {
      let reads: number = 0;
      const inverse: Float64Array = new Proxy(rawInverse, {
        get: (target, prop) => {
          if (typeof prop === "string" && /^\d+$/.test(prop)) ++reads;
          const val: unknown = Reflect.get(target, prop, target);
          return typeof val === "function" ? val.bind(target) : val;
        },
      });
      const system: IImpactSystem = {
        rows: [],
        inverse,
        speeds: speeds.slice(),
        scales: Float64Array.of(2, 1.5, 1, 0.5),
      };
      return { result: pushTogether(system, aims, undefined, initial), reads };
    };

    const cold = run();
    // Perturb converged solution slightly to mimic warm-starting after a newly driven contact.
    const warmPushes: Float64Array = cold.result.pushes.slice();
    warmPushes[3] = 0;
    const warmSpeeds: Float64Array = speeds.slice();
    for (let k: number = 0; k < size; ++k)
      for (let l: number = 0; l < size; ++l)
        warmSpeeds[l] += rawInverse[l * size + k]! * warmPushes[k]!;
    const warm = run({ pushes: warmPushes, speeds: warmSpeeds });

    for (let i: number = 0; i < size; ++i)
      assert.ok(
        Math.abs(warm.result.pushes[i]! - cold.result.pushes[i]!) < 1e-10,
        `push[${i}]: warm=${warm.result.pushes[i]} cold=${cold.result.pushes[i]}`,
      );
    assert.ok(
      warm.reads < cold.reads,
      `expected warm reads (${warm.reads}) < cold reads (${cold.reads})`,
    );
  });
});
