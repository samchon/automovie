import { AutoMovieGeometryVector3 } from "@automovie/geometry";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { IBearing } from "./IBearing";
import { SupportLoadSolver4x4 } from "./SupportLoadSolver4x4";
import { prepareLoadSearch } from "./prepareLoadSearch";

const { factor4x4, solve4x4, solve4x4Transposed } = SupportLoadSolver4x4;

function matVec4(a: Float64Array, x: Float64Array): Float64Array {
  const out = new Float64Array(4);
  for (let r: number = 0; r < 4; ++r) {
    let s: number = 0;
    for (let c: number = 0; c < 4; ++c) s += a[4 * r + c]! * x[c]!;
    out[r] = s;
  }
  return out;
}

function matTVec4(a: Float64Array, y: Float64Array): Float64Array {
  const out = new Float64Array(4);
  for (let c: number = 0; c < 4; ++c) {
    let s: number = 0;
    for (let r: number = 0; r < 4; ++r) s += a[4 * r + c]! * y[r]!;
    out[c] = s;
  }
  return out;
}

describe("SupportLoadSolver4x4 and prepareLoadSearch", (): void => {
  test.each([4, 8])("refining a direction prices the basis once and visits all %i contacts", (count) => {
    const up = { x: 0, y: 1, z: 0 };
    function run(full: boolean, tilt: number) {
      let visits = 0;
      let reads = 0;
      const contacts = Array.from({ length: count }, (_, i): IBearing => ({
        arm: { x: i & 1 ? 1 : -1, y: 0, z: i & 2 ? 1 : -1 },
        normal: { ...up }, tangent: { x: 1, y: 0, z: 0 },
        cosine: 0.8, sine: 0.6, reach: "cone", pull: 0,
      }));
      const bearings = new Proxy(contacts, {
        get(rows, key) {
          if (typeof key === "string" && /^\d+$/u.test(key)) ++visits;
          return Reflect.get(rows, key);
        },
      });
      const warm = full ? {
        valid: false, owners: new Int32Array(4), forces: new Float64Array(12),
        push: new Float64Array(3), demand: new Float64Array(4), shares: new Float64Array(4),
      } : undefined;
      const original = Float64Array;
      const push = { ...up, x: tilt };
      const demand = Float64Array.of(tilt, 1, 0, 0);
      const search = (() => {
        try {
          globalThis.Float64Array = new Proxy(original, {
            construct(target, args) {
              const array: Float64Array = Reflect.construct(target, args);
              if (array.length !== 16) return array;
              return new Proxy(array, {
                get(buffer, key) {
                  if (key === "fill") return buffer.fill.bind(buffer);
                  if (typeof key === "string" && /^\d+$/u.test(key)) ++reads;
                  return Reflect.get(buffer, key);
                },
              });
            },
          });
          return prepareLoadSearch(bearings, push, demand, 2, warm);
        } finally {
          globalThis.Float64Array = original;
        }
      })();
      const carried = search.carry();
      assert.ok(carried.success);
      const coarse = search.reach(1, 0, Infinity);
      contacts[0] = { ...contacts[0]!, normal: { x: 0, y: 0, z: 1 } };
      visits = reads = 0;
      const again = search.reach(1, 0, Infinity);
      const work = { visits, reads };
      const fine = search.reach(1, 0);
      const loads = search.loads();
      const reverse = search.reach(-1, -0);
      return { work, results: { carried, coarse, again, fine, loads, reverse, final: search.loads() } };
    }
    for (const tilt of [0, 0.125]) {
      const direct = run(false, tilt);
      const full = run(true, tilt);
      assert.deepEqual(direct.results, full.results);
      assert.ok(direct.work.visits >= count);
      assert.equal(direct.work.visits, full.work.visits);
      assert.equal(direct.work.reads, 0);
      assert.ok(full.work.reads >= 16);
    }
  });

  test("last column trials preserve the row permutation and rejected factors", () => {
    const basis = Float64Array.of(
      0, 0, 1, 1,
      1, 0, 0, 0,
      0, 1, 0, 0,
      0, 0, 1, 2,
    );
    const lu = new Float64Array(16);
    const piv = new Int32Array(4);
    assert.ok(factor4x4(basis, lu, piv));
    let reads = 0;
    function count(array: Float64Array): Float64Array {
      return new Proxy(array, {
        get(buffer, key) {
          if (typeof key === "string" && /^\d+$/u.test(key)) ++reads;
          return Reflect.get(buffer, key);
        },
      });
    }
    for (const delta of [0, 32 * Number.EPSILON, 64 * Number.EPSILON, Infinity, -2]) {
      const column = Float64Array.of(1, -0, 3, 1 + delta);
      const trial = basis.slice();
      column.forEach((value, i) => { trial[4 * i + 3] = value; });
      const full = new Float64Array(16);
      const permutation = new Int32Array(4);
      reads = 0;
      const expected = factor4x4(count(trial), full, permutation);
      assert.equal(expected, delta === 64 * Number.EPSILON || delta === -2);
      assert.ok(reads > column.length);
      const before = lu.slice();
      const order = piv.slice();
      reads = 0;
      assert.equal(SupportLoadSolver4x4.factorLastColumn(count(column), lu, piv), expected);
      assert.ok(reads <= column.length);
      assert.deepEqual(piv, expected ? permutation : order);
      assert.deepEqual(lu, expected ? full : before);
    }
  });

  test.each([4, 8])("reloads only exchanged support coordinates over %i opposite reaches", (count) => {
    const up = { x: 0, y: 1, z: 0 };
    const bearings: IBearing[] = [-1, 1].flatMap((x) => [-1, 1].map((z): IBearing => ({
      arm: { x, y: 0, z }, normal: up, tangent: { x: 1, y: 0, z: 0 },
      cosine: 1, sine: 0, reach: "cone", pull: 0,
    })));
    function run(full: boolean) {
      let reads = 0;
      let writes = 0;
      const Original = Float64Array;
      const demand = Float64Array.of(0, 1, 0, 0);
      const warm = full ? {
        valid: false, owners: new Int32Array(4).fill(-1), forces: new Float64Array(12),
        push: new Float64Array(3), demand: new Float64Array(4), shares: new Float64Array(4),
      } : undefined;
      // An initially invalid warm basis starts cold and requires full column reads.
      const search = (() => {
        try {
          globalThis.Float64Array = new Proxy(Original, {
            construct(target, args) {
              const array: Float64Array = Reflect.construct(target, args);
              if (array.length !== 8) return array;
              return new Proxy(array, {
                get(buffer, key) {
                  if (key === "fill") return buffer.fill.bind(buffer);
                  if (typeof key === "string" && /^\d+$/u.test(key)) ++reads;
                  return Reflect.get(buffer, key);
                },
                set(buffer, key, value) {
                  if (typeof key === "string" && /^\d+$/u.test(key)) ++writes;
                  return Reflect.set(buffer, key, value);
                },
              });
            },
          });
          return prepareLoadSearch(bearings, up, demand, 2, warm);
        } finally {
          globalThis.Float64Array = Original;
        }
      })();
      const carry = search.carry();
      assert.ok(carry.success);
      const reaches = Array.from({ length: count }, (_, i) => {
        const sign = i % 2 ? -1 : 1;
        const result = search.reach(sign, 0);
        assert.equal(result.x, sign);
        return { result, loads: search.loads() };
      });
      return { carry, reaches, reads, writes };
    }
    const direct = run(false);
    const full = run(true);
    assert.deepEqual(direct.carry, full.carry);
    assert.deepEqual(direct.reaches, full.reaches);
    const bound = 8 * (count + 1) + direct.writes;
    assert.ok(direct.reads <= bound);
    assert.ok(full.reads > bound);
  });

  test("solves nonsymmetric row-permuted 4x4 A and A^T with c·x = b·y parity and enforces 34*eps cancellation gate", (): void => {
    // Non-self-inverse row permutation [1, 2, 3, 0] of an asymmetric matrix so P != P^T.
    const A = Float64Array.of(
      0.5, 4.0, -1.0, 2.0,
      0.25, -0.5, 5.0, -1.5,
      -0.1, 0.2, 0.3, 6.0,
      3.0, -1.0, 0.5, 0.25,
    );
    const lu = new Float64Array(16);
    const piv = new Int32Array(4);
    assert.equal(factor4x4(A, lu, piv), true);
    const xTrue = Float64Array.of(1.25, -2.5, 0.75, 3.0);
    const yTrue = Float64Array.of(-0.5, 1.5, -2.25, 0.8);
    const b = matVec4(A, xTrue);
    const c = matTVec4(A, yTrue);
    const xOut = new Float64Array(4);
    const yOut = new Float64Array(4);
    const tmp = new Float64Array(4);
    solve4x4(lu, piv, b, xOut);
    solve4x4Transposed(lu, piv, c, tmp, yOut);
    // In-place solving (`out === rhs`) under row swaps must match disjoint outputs identically.
    const bInPlace = b.slice();
    const cInPlace = c.slice();
    solve4x4(lu, piv, bInPlace, bInPlace);
    solve4x4Transposed(lu, piv, cInPlace, tmp, cInPlace);
    assert.deepEqual(bInPlace, xOut);
    assert.deepEqual(cInPlace, yOut);
    for (let i: number = 0; i < 4; ++i) {
      assert.ok(Math.abs(xOut[i]! - xTrue[i]!) < 1e-13, `x[${i}]: ${xOut[i]} vs ${xTrue[i]}`);
      assert.ok(Math.abs(yOut[i]! - yTrue[i]!) < 1e-13, `y[${i}]: ${yOut[i]} vs ${yTrue[i]}`);
    }
    // Adjoint identity: c · x === b · y.
    let cx: number = 0;
    let by: number = 0;
    for (let i: number = 0; i < 4; ++i) {
      cx += c[i]! * xOut[i]!;
      by += b[i]! * yOut[i]!;
    }
    assert.ok(Math.abs(cx - by) < 1e-12, `c·x=${cx} vs b·y=${by}`);

    // Cancellation gate around 34*eps on [[1, 1], [1, 1 + delta]] ⊕ I_2:
    // delta = 0 and delta = 32*eps must be rejected; delta = 64*eps must succeed with bounded backward error.
    for (const [delta, expected] of [
      [0, false],
      [32 * Number.EPSILON, false],
      [64 * Number.EPSILON, true],
    ] as const) {
      const m = Float64Array.of(
        1, 1, 0, 0,
        1, 1 + delta, 0, 0,
        0, 0, 1, 0,
        0, 0, 0, 1,
      );
      const ok: boolean = factor4x4(m, lu, piv);
      assert.equal(ok, expected, `delta=${delta} expected ${expected}`);
      if (ok) {
        const rhs = Float64Array.of(2, 2 + delta, 3, -4);
        solve4x4(lu, piv, rhs, xOut);
        const ax = matVec4(m, xOut);
        let maxRes: number = 0;
        let maxX: number = 0;
        for (let i: number = 0; i < 4; ++i) {
          maxRes = Math.max(maxRes, Math.abs(ax[i]! - rhs[i]!));
          maxX = Math.max(maxX, Math.abs(xOut[i]!));
        }
        assert.ok(maxRes <= 64 * Number.EPSILON * (2 * maxX + 4), `backward residual ${maxRes}`);
      }
    }
  });

  test("exercises carry/reach/loads with repeated bearings, opposite reaches, infeasible demand, and open rays", (): void => {
    const up = AutoMovieGeometryVector3.create(0, 1, 0);
    const tangentX = AutoMovieGeometryVector3.create(1, 0, 0);
    const mu: number = 0.5;
    const inv: number = 1 / Math.hypot(1, mu);
    const cone = { normal: up, tangent: tangentX, cosine: inv, sine: mu * inv, reach: "cone" as const, pull: 0 };
    // Repeated identical bearing at (-0.2, 0, 0) + opposite corner (+0.3, 0, 0.2) + (-0.1, 0, -0.2).
    const bearings: readonly IBearing[] = [
      { arm: AutoMovieGeometryVector3.create(-0.2, 0, 0), ...cone },
      { arm: AutoMovieGeometryVector3.create(-0.2, 0, 0), ...cone },
      { arm: AutoMovieGeometryVector3.create(0.3, 0, 0.2), ...cone },
      { arm: AutoMovieGeometryVector3.create(-0.1, 0, -0.2), ...cone },
    ];
    const push = AutoMovieGeometryVector3.create(0, 1, 0);
    const demand = Float64Array.of(0, 1, 0, 0);
    const search = prepareLoadSearch(bearings, push, demand, 0.5);
    const carried = search.carry();
    assert.equal(carried.success, true);

    const reachPosX = search.reach(1, 0);
    const reachNegX = search.reach(-1, 0);
    assert.equal(reachPosX.open, false);
    assert.equal(reachNegX.open, false);
    assert.ok(Math.abs(reachPosX.x - 0.3) < 1e-6, `max x=${reachPosX.x}`);
    assert.ok(Math.abs(reachNegX.x - -0.2) < 1e-6, `min x=${reachNegX.x}`);
    // Loads retain valid force balance across calls.
    const loads = search.loads();
    let fy: number = 0;
    for (let i: number = 0; i < bearings.length; ++i) {
      const f = AutoMovieGeometryVector3.create(loads[3 * i]!, loads[3 * i + 1]!, loads[3 * i + 2]!);
      assert.ok(AutoMovieGeometryVector3.dot(f, up) >= -1e-9, "non-negative normal load");
      fy += f.y;
    }
    assert.ok(Math.abs(fy - 1) < 1e-6, `sum fy=${fy}`);

    // Infeasible downward demand on upward-only floor -> carry().success === false.
    const infeasible = prepareLoadSearch(bearings, AutoMovieGeometryVector3.create(0, -1, 0), Float64Array.of(0, -1, 0, 0), 0.5);
    assert.equal(infeasible.carry().success, false);

    // Unbounded adhesive bearings (`reach: "space"`) yield open ray on reach.
    const glued: readonly IBearing[] = [
      { arm: AutoMovieGeometryVector3.create(-0.2, 0, 0), normal: up, tangent: tangentX, cosine: 0, sine: 1, reach: "space", pull: 0 },
      { arm: AutoMovieGeometryVector3.create(0.2, 0, 0), normal: up, tangent: tangentX, cosine: 0, sine: 1, reach: "space", pull: 0 },
    ];
    const openSearch = prepareLoadSearch(glued, push, demand, 0.2);
    assert.equal(openSearch.carry().success, true);
    assert.equal(openSearch.reach(1, 0).open, true);
  });
});
