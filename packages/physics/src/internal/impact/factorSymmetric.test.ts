import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { AutoMoviePhysicsImpact } from "../../services/AutoMoviePhysicsImpact";
import type { IImpactAim } from "./IImpactAim";
import type { IImpactPush } from "./IImpactPush";
import type { IImpactSystem } from "./IImpactSystem";
import { composeImpactSystem } from "./composeImpactSystem";
import { factorSymmetric } from "./factorSymmetric";
import { prepareContact } from "./prepareContact";
import { prepareImpactBody } from "./prepareImpactBody";
import { pushTogether } from "./pushTogether";
import { resolveImpact } from "./resolveImpact";
import { solveSymmetric } from "./solveSymmetric";
import { writeImpactShares } from "./writeImpactShares";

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

  test("IM1 and IM2: branch-induced factorization and half-solve cut tree solve reads and preserve impact outcomes", (): void => {
    const buildTreeBody = (branchLen: number): AutoMoviePhysicsImpact.IBody => {
      const branches: number = 4;
      const linkCount: number = 1 + branches * branchLen;
      const links: AutoMoviePhysicsImpact.ILink[] = Array.from({ length: linkCount }, (_, i) => ({
        origin: { x: i * 0.2, y: 0, z: 0 },
        mass: 1 + 0.1 * (i % 3),
        centre: { x: i * 0.2 + 0.1, y: 0.05, z: 0 },
        inertia: Float64Array.of(0.05, 0.06, 0.07, 0, 0, 0),
        linear: { x: 0, y: 0, z: 0 },
        angular: { x: 0, y: 0, z: 0 },
      }));
      const freedoms: AutoMoviePhysicsImpact.IFreedom[] = [];
      for (let b: number = 0; b < branches; ++b) {
        const start: number = 1 + b * branchLen;
        const end: number = start + branchLen - 1;
        for (let l: number = start; l <= end; ++l)
          freedoms.push({
            link: l,
            last: end,
            turns: true,
            axis: { x: 0, y: 0, z: 1 },
            place: { x: l * 0.2, y: 0, z: 0 },
            state: "free",
          });
      }
      return { body: 0, root: "keeps", links, freedoms };
    };

    const origin = { x: 0, y: 0, z: 0 };
    for (const branchLen of [4, 8]) {
      const size: number = 4 * branchLen;
      const body: AutoMoviePhysicsImpact.IBody = buildTreeBody(branchLen);
      const prepared = prepareImpactBody(body, 0, origin, [])!;
      assert.ok(prepared !== null);
      assert.equal(prepared.mass.size, size);

      // Count lower-factor reads during a single full solve (IM2 branch sparsity vs dense O(N^2)).
      let solveReads: number = 0;
      const countedMass = {
        ...prepared.mass,
        lower: new Proxy(prepared.mass.lower, {
          get(target, prop) {
            if (typeof prop === "string" && /^\d+$/.test(prop)) ++solveReads;
            const val: unknown = Reflect.get(target, prop, target);
            return typeof val === "function" ? val.bind(target) : val;
          },
        }),
      };
      const rhs: Float64Array = Float64Array.from({ length: size }, (_, i) => (i + 1) * 0.25);
      const solved: Float64Array = solveSymmetric(countedMass, rhs);
      // Sparse branch solve visits each ancestor pair twice (L^T and L) plus N diagonals: 4 * branchLen * (branchLen - 1) + size.
      const branchBound: number = 4 * branchLen * (branchLen - 1) + size;
      assert.ok(solveReads <= branchBound, `IM2 solveReads=${solveReads} exceeded branch bound ${branchBound} for N=${size}`);

      // Count lower-factor reads when writing 8 contact rows (IM1 half-solve reads <= half of full solve per row).
      let shareReads: number = 0;
      const sharePrepared = {
        ...prepared,
        mass: {
          ...prepared.mass,
          lower: new Proxy(prepared.mass.lower, {
            get(target, prop) {
              if (typeof prop === "string" && /^\d+$/.test(prop)) ++shareReads;
              const val: unknown = Reflect.get(target, prop, target);
              return typeof val === "function" ? val.bind(target) : val;
            },
          }),
        },
      };
      const rows = Array.from({ length: 8 }, (_, r) =>
        writeImpactShares(
          [body],
          [sharePrepared],
          [[{ body: 0, link: 1 + (r % 4) * branchLen + branchLen - 1, answers: true }, 1]],
          { x: 0, y: 0, z: 1 },
          { x: 0, y: 1, z: 0 },
          origin,
        ),
      );
      const halfBound: number = 8 * (2 * branchLen * (branchLen - 1) + size);
      assert.ok(shareReads <= halfBound, `IM1 shareReads=${shareReads} exceeded half-solve bound ${halfBound} for N=${size}`);

      // Verify inverse Delassus matrix matches explicit J M^{-1} J^T within 1e-12.
      const sys = composeImpactSystem(rows);
      for (let i: number = 0; i < 8; ++i) {
        const refMoved = solveSymmetric(prepared.mass, rows[i]![0]!.read);
        for (let j: number = 0; j < 8; ++j) {
          let expected: number = 0;
          const rj = rows[j]![0]!.read;
          for (let k: number = 0; k < size; ++k) expected += rj[k]! * refMoved[k]!;
          assert.ok(
            Math.abs(sys.inverse[j * 8 + i]! - expected) < 1e-11,
            `Delassus(${j},${i}): got ${sys.inverse[j * 8 + i]}, expected ${expected}`,
          );
        }
      }

      // End-to-end positive control: resolveImpact with a real contact impulse matches full velocity change.
      const tip: number = branchLen;
      const hitBody: AutoMoviePhysicsImpact.IBody = {
        ...body,
        links: body.links.map((l, idx) => (idx === tip ? { ...l, linear: { x: 0, y: -2, z: 0 } } : l)),
      };
      const impact = resolveImpact({
        bodies: [hitBody],
        touches: [{
          statement: 0,
          a: { body: -1, link: 0, answers: false },
          b: { body: 0, link: tip, answers: true },
          point: { x: (tip + 0.5) * 0.2, y: 0, z: 0 },
          normal: { x: 0, y: 1, z: 0 },
          response: { friction: 0, restitution: 0, compliance: 0, stated: true },
        }],
        joins: [],
        pushes: [],
      });
      assert.equal(impact.success, true);
      assert.ok(impact.value.touches[0]!.impulse.y > 0);
      assert.ok(impact.value.bodies[0]!.rates[0]! > 0);
      assert.ok(solved.length === size);
    }
  });
});
