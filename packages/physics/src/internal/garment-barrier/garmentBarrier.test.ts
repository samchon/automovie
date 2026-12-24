import { nclose } from "@automovie/config";
import assert from "node:assert/strict";
import { describe, it } from "vitest";

import { advanceGarmentPair } from "./advanceGarmentPair";
import { classifyGarmentPair } from "./classifyGarmentPair";
import { differentiateGarmentCross } from "./differentiateGarmentCross";
import { differentiateGarmentPair } from "./differentiateGarmentPair";
import { measureGarmentPair } from "./measureGarmentPair";
import { prepareGarmentBarrier } from "./prepareGarmentBarrier";
import { projectSemidefinite } from "./projectSemidefinite";
import { readGarmentPair } from "./readGarmentPair";

const FIRST: readonly number[] = [0, 1, 2, 3];

function relative(edges: boolean, points: readonly number[]): Float64Array {
  const y: Float64Array = new Float64Array(9);
  readGarmentPair(edges, FIRST, points, y);
  return y;
}

/** Poses whose closest features are known by construction, after IPC Toolkit's distance type tests. */
const POINTS: readonly (readonly [number, readonly number[]])[] = [
  [6, [0.2, 0.5, 0.2, 0, 0, 0, 1, 0, 0, 0, 0, 1]],
  [0, [-0.3, 0.5, -0.3, 0, 0, 0, 1, 0, 0, 0, 0, 1]],
  [1, [1.6, 0.5, -0.1, 0, 0, 0, 1, 0, 0, 0, 0, 1]],
  [2, [-0.1, 0.5, 1.6, 0, 0, 0, 1, 0, 0, 0, 0, 1]],
  [3, [0.4, 0.5, -0.3, 0, 0, 0, 1, 0, 0, 0, 0, 1]],
  [4, [0.8, 0.5, 0.9, 0, 0, 0, 1, 0, 0, 0, 0, 1]],
  [5, [-0.3, 0.5, 0.4, 0, 0, 0, 1, 0, 0, 0, 0, 1]],
];
const EDGES: readonly (readonly [number, readonly number[]])[] = [
  [8, [-1, 0, 0, 1, 0, 0, 0.1, 0.5, -1, 0.1, 0.5, 1]],
  [0, [0, 0, 0, 1, 0, 0.2, -0.3, 0.4, -0.3, -1, 0.5, -2]],
  [1, [0, 0, 0, 1, 0, 0.2, -1, 0.5, -2, -0.3, 0.4, -0.3]],
  [3, [1, 0, 0.2, 0, 0, 0, -0.3, 0.4, -0.3, -1, 0.5, -2]],
  [4, [1, 0, 0.2, 0, 0, 0, -1, 0.5, -2, -0.3, 0.4, -0.3]],
  [2, [0, 0, 0, 1, 0, 0, -0.3, 0.4, -1, -0.3, 0.4, 1]],
  [5, [1, 0, 0, 0, 0, 0, -0.3, 0.4, -1, -0.3, 0.4, 1]],
  [6, [-0.3, 0.4, -1, -0.3, 0.4, 1, 0, 0, 0, 1, 0, 0]],
  [7, [-0.3, 0.4, -1, -0.3, 0.4, 1, 1, 0, 0, 0, 0, 0]],
];

/** Squared distance by exhaustive search over both features' parameters. */
function search(edges: boolean, p: readonly number[]): number {
  const n: number = 200;
  let least: number = Infinity;
  for (let i: number = 0; i <= n; ++i)
    for (let j: number = 0; j <= (edges ? n : n - i); ++j) {
      const s: number = i / n;
      const t: number = j / n;
      let square: number = 0;
      for (let k: number = 0; k < 3; ++k) {
        const first: number = edges ? p[k]! + s * (p[3 + k]! - p[k]!) : p[k]!;
        const second: number = edges ? p[6 + k]! + t * (p[9 + k]! - p[6 + k]!)
          : p[3 + k]! + s * (p[6 + k]! - p[3 + k]!) + t * (p[9 + k]! - p[3 + k]!);
        square += (first - second) ** 2;
      }
      least = Math.min(least, square);
    }
  return least;
}

describe("garmentBarrier", () => {
  it("classifies every closest feature and measures its distance", () => {
    for (const [edges, cases] of [[false, POINTS], [true, EDGES]] as const)
      for (const [type, points] of cases) {
        const y: Float64Array = relative(edges, points);
        assert.equal(classifyGarmentPair(edges, y), type);
        const square: number = measureGarmentPair(edges, type, y);
        const sampled: number = search(edges, points);
        // The search samples the features 1/200 apart.
        assert.ok(square <= sampled + 1e-12 && Math.sqrt(sampled) - Math.sqrt(square) < 0.01);
      }
  });

  it("differentiates each distance, as the source's derivative tests do", () => {
    const h: number = 1e-5;
    for (const [edges, cases] of [[false, POINTS], [true, EDGES]] as const)
      for (const [type, points] of cases) {
        const y: Float64Array = relative(edges, points);
        const gradient: Float64Array = new Float64Array(9);
        const hessian: Float64Array = new Float64Array(81);
        const square: number = differentiateGarmentPair(edges, type, y, gradient, hessian);
        assert.ok(nclose(square, measureGarmentPair(edges, type, y), 1e-12));
        for (let i: number = 0; i < 9; ++i) {
          const up: Float64Array = y.slice();
          const down: Float64Array = y.slice();
          up[i]! += h;
          down[i]! -= h;
          assert.ok(nclose(gradient[i]!, (measureGarmentPair(edges, type, up) -
            measureGarmentPair(edges, type, down)) / (2 * h), 1e-8), `${edges} ${type} ${i}`);
          const high: Float64Array = new Float64Array(9);
          const low: Float64Array = new Float64Array(9);
          differentiateGarmentPair(edges, type, up, high, new Float64Array(81));
          differentiateGarmentPair(edges, type, down, low, new Float64Array(81));
          for (let j: number = 0; j < 9; ++j)
            assert.ok(nclose(hessian[9 * i + j]!, (high[j]! - low[j]!) / (2 * h), 1e-7), `${edges} ${type} ${i} ${j}`);
        }
      }
  });

  it("differentiates the squared cross product of two edges", () => {
    const y: Float64Array = Float64Array.from([0.3, -0.2, 0.9, 0.4, 0.1, 0.7, 0, 0, 0]);
    const gradient: Float64Array = new Float64Array(9);
    const hessian: Float64Array = new Float64Array(81);
    differentiateGarmentCross(y, gradient, hessian);
    const h: number = 1e-5;
    for (let i: number = 0; i < 6; ++i) {
      const up: Float64Array = y.slice();
      const down: Float64Array = y.slice();
      up[i]! += h;
      down[i]! -= h;
      const high: Float64Array = new Float64Array(9);
      const low: Float64Array = new Float64Array(9);
      const a: number = differentiateGarmentCross(up, high, new Float64Array(81));
      const b: number = differentiateGarmentCross(down, low, new Float64Array(81));
      assert.ok(nclose(gradient[i]!, (a - b) / (2 * h), 1e-8));
      for (let j: number = 0; j < 9; ++j)
        assert.ok(nclose(hessian[9 * i + j]!, (high[j]! - low[j]!) / (2 * h), 1e-8));
    }
  });

  it("clamps only the negative eigenvalues of a symmetric matrix", () => {
    for (const n of [3, 6, 9]) {
      const a: Float64Array = new Float64Array(n * n);
      for (let i: number = 0; i < n; ++i)
        for (let j: number = 0; j <= i; ++j) {
          a[n * i + j] = Math.sin(7 * i + 13 * j + n);
          a[n * j + i] = a[n * i + j]!;
        }
      const upper: Float64Array = a.slice();
      const vectors: Float64Array = new Float64Array(n * n);
      const values: Float64Array = new Float64Array(3 * n);
      projectSemidefinite(n, upper, vectors, values);
      assert.ok(values.subarray(0, n).some((x) => x < 0) && values.subarray(0, n).some((x) => x > 0));
      for (let k: number = 0; k < n; ++k)
        for (let i: number = 0; i < n; ++i) {
          let before: number = 0;
          let after: number = 0;
          for (let j: number = 0; j < n; ++j) {
            before += a[n * i + j]! * vectors[n * j + k]!;
            after += upper[n * i + j]! * vectors[n * j + k]!;
          }
          assert.ok(nclose(before, values[k]! * vectors[n * i + k]!, 1e-13));
          assert.ok(nclose(after, Math.max(0, values[k]!) * vectors[n * i + k]!, 1e-13));
        }
    }
  });

  it("differentiates the stored barrier, also between nearly parallel edges", () => {
    const activation: number = 0.8;
    const offset: number = 0.2;
    const barrier = prepareGarmentBarrier(activation);
    const h: number = 1e-6;
    for (const [edges, cases] of [[false, POINTS], [true, EDGES]] as const)
      for (const [type, points] of cases)
        for (const parallel of edges ? [0, 20] : [0]) {
          const pairs = [{ vertices: [0, 1, 2, 3] as const, edges, type, offset, parallel }];
          const at = (i: number, dx: number): number => {
            const moved: number[] = [...points];
            moved[i]! += dx;
            return barrier.energy(pairs, moved)!;
          };
          const force: Float64Array = new Float64Array(12);
          const blocks: Map<string, number[]> = new Map();
          barrier.differentiate(pairs, points, (i, x, y, z): void => {
            force[3 * i]! += x;
            force[3 * i + 1]! += y;
            force[3 * i + 2]! += z;
          }, (row, column, values): void => {
            assert.ok(row >= column);
            blocks.set(`${row}:${column}`, [...values]);
          });
          const gradientOnly: Float64Array = new Float64Array(12);
          assert.ok(barrier.differentiate(pairs, points, (i, x, y, z): void => {
            gradientOnly[3 * i]! += x;
            gradientOnly[3 * i + 1]! += y;
            gradientOnly[3 * i + 2]! += z;
          }));
          assert.deepEqual(gradientOnly, force);
          assert.ok(at(0, 0) > 0, `${edges} ${type} ${parallel}: ${at(0, 0)}`);
          for (let i: number = 0; i < 12; ++i)
            assert.ok(nclose(force[i]!, (at(i, h) - at(i, -h)) / (2 * h), 1e-7), `${edges} ${type} ${i}`);
          // The projection keeps every curvature along any direction.
          const direction: number[] = points.map((_, i) => Math.sin(3 * i + 1));
          let projected: number = 0;
          for (const [key, values] of blocks) {
            const [row, column] = key.split(":").map(Number) as [number, number];
            for (let p: number = 0; p < 3; ++p)
              for (let q: number = 0; q < 3; ++q)
                projected += (row === column ? 1 : 2) * values[3 * p + q]! *
                  direction[3 * row + p]! * direction[3 * column + q]!;
          }
          const along = (t: number): number =>
            barrier.energy(pairs, points.map((x, i) => x + t * direction[i]!))!;
          const step: number = 1e-4;
          const exact: number = (along(step) - 2 * along(0) + along(-step)) / step ** 2;
          assert.ok(projected >= exact - 1e-3 * (1 + Math.abs(exact)), `${edges} ${type}: ${projected} < ${exact}`);
          assert.ok(projected >= 0);
        }
  });

  it("refuses to store energy at or inside the offset", () => {
    const barrier = prepareGarmentBarrier(0.1);
    const points: readonly number[] = POINTS[0]![1];
    const pair = { vertices: [0, 1, 2, 3] as const, edges: false, type: 6, parallel: 0 };
    assert.equal(barrier.energy([{ ...pair, offset: 0.5 }], points), null);
    assert.equal(barrier.energy([{ ...pair, offset: 0.6 }], points), null);
    assert.equal(barrier.energy([{ ...pair, offset: 0.3 }], points), 0);
  });

  it("stops a point over a triangle that turns during the step", () => {
    // The triangle's corners move by up to 0.4 against its 0.3 size, so its
    // normal turns. The point comes within the target over the face's
    // interior by t = 0.4375 and stays outside every edge's and corner's.
    const start: readonly number[] = [
      -0.09576714970171452, 0.07956994278356433, -0.1465609984472394,
      -0.18143002372235062, 0.08419074350968003, 0.0917676392942667,
      0.06588523909449577, 0.1220309547148645, 0.06932394895702601,
      0.18337044697254898, -0.012325828801840544, -0.15575919449329378,
    ];
    const steps: readonly number[] = [
      0.0969735959544778, -0.03633949458599091, 0.19162863176316025,
      0.048446956835687165, -0.2403186995536089, -0.2945200925692916,
      -0.1188702343031764, 0.11210088357329369, -0.28791578505188226,
      -0.35757352132350206, -0.27672662399709225, 0.20504561830312015,
    ];
    const time: number = advanceGarmentPair(false, FIRST, start, steps, 0.0005, 1);
    assert.ok(time < 0.4375, String(time));
  });

  it("matches independent sampled distances on seeded random pairs", () => {
    let seed: number = 0x5eed1234;
    const rnd = (): number => {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      return seed / 4294967296;
    };
    const point = (): number[] => [(rnd() - 0.5) * 0.4, (rnd() - 0.5) * 0.4, (rnd() - 0.5) * 0.4];
    const sub = (a: readonly number[], b: readonly number[]): number[] =>
      [a[0]! - b[0]!, a[1]! - b[1]!, a[2]! - b[2]!];
    const dot = (a: readonly number[], b: readonly number[]): number =>
      a[0]! * b[0]! + a[1]! * b[1]! + a[2]! * b[2]!;
    const length = (a: readonly number[]): number => Math.sqrt(dot(a, a));
    const add = (a: readonly number[], b: readonly number[], scale: number): number[] =>
      [a[0]! + scale * b[0]!, a[1]! + scale * b[1]!, a[2]! + scale * b[2]!];
    const pointTriangle = (p: readonly number[], a: readonly number[], b: readonly number[], c: readonly number[]): number => {
      const ab = sub(b, a), ac = sub(c, a), ap = sub(p, a);
      const d1 = dot(ab, ap), d2 = dot(ac, ap);
      if (d1 <= 0 && d2 <= 0) return length(ap);
      const bp = sub(p, b), d3 = dot(ab, bp), d4 = dot(ac, bp);
      if (d3 >= 0 && d4 <= d3) return length(bp);
      const vc = d1 * d4 - d3 * d2;
      if (vc <= 0 && d1 >= 0 && d3 <= 0) return length(sub(p, add(a, ab, d1 / (d1 - d3))));
      const cp = sub(p, c), d5 = dot(ab, cp), d6 = dot(ac, cp);
      if (d6 >= 0 && d5 <= d6) return length(cp);
      const vb = d5 * d2 - d1 * d6;
      if (vb <= 0 && d2 >= 0 && d6 <= 0) return length(sub(p, add(a, ac, d2 / (d2 - d6))));
      const va = d3 * d6 - d5 * d4;
      if (va <= 0 && d4 - d3 >= 0 && d5 - d6 >= 0)
        return length(sub(p, add(b, sub(c, b), (d4 - d3) / ((d4 - d3) + (d5 - d6)))));
      const sum = 1 / (va + vb + vc);
      return length(sub(p, add(add(a, ab, vb * sum), ac, vc * sum)));
    };
    const segment = (p1: readonly number[], q1: readonly number[], p2: readonly number[], q2: readonly number[]): number => {
      const d1 = sub(q1, p1), d2 = sub(q2, p2), r = sub(p1, p2);
      const a = dot(d1, d1), e = dot(d2, d2), f = dot(d2, r);
      let s = 0, t = 0;
      if (!(a <= 1e-30 && e <= 1e-30)) {
        if (a <= 1e-30) t = Math.max(0, Math.min(1, f / e));
        else {
          const c = dot(d1, r);
          if (e <= 1e-30) s = Math.max(0, Math.min(1, -c / a));
          else {
            const b = dot(d1, d2), den = a * e - b * b;
            s = den > 0 ? Math.max(0, Math.min(1, (b * f - c * e) / den)) : 0;
            t = (b * s + f) / e;
            if (t < 0) { t = 0; s = Math.max(0, Math.min(1, -c / a)); }
            else if (t > 1) { t = 1; s = Math.max(0, Math.min(1, (b - c) / a)); }
          }
        }
      }
      return length(sub(add(p1, d1, s), add(p2, d2, t)));
    };
    const distance = (edges: boolean, vertices: readonly number[], positions: readonly number[], steps: readonly number[], time: number): number => {
      const at = (k: number): number[] => {
        const i = vertices[k]!;
        return [
          positions[3 * i]! + time * steps[3 * i]!,
          positions[3 * i + 1]! + time * steps[3 * i + 1]!,
          positions[3 * i + 2]! + time * steps[3 * i + 2]!,
        ];
      };
      return edges
        ? segment(at(0), at(1), at(2), at(3))
        : pointTriangle(at(0), at(1), at(2), at(3));
    };
    const vertices = [0, 1, 2, 3];
    /** The source's motion bound: each feature's largest travel about the mean motion. */
    const bound = (edges: boolean, steps: readonly number[]): number => {
      const mean: number[] = [0, 1, 2].map((k) => (steps[k]! + steps[3 + k]! + steps[6 + k]! + steps[9 + k]!) / 4);
      const travel = (i: number): number => length(sub(steps.slice(3 * i, 3 * i + 3), mean));
      return edges
        ? Math.max(travel(0), travel(1)) + Math.max(travel(2), travel(3))
        : travel(0) + Math.max(travel(1), travel(2), travel(3));
    };
    // Pairs stopped before their limit and pairs let through it, by kind.
    const stopped: [number, number] = [0, 0];
    const passed: [number, number] = [0, 0];
    for (let iter: number = 0; iter < 320; ++iter) {
      const edges: boolean = iter % 2 === 0;
      const reach: number = iter % 4 < 2 ? 0.1 : 0.8;
      const start: number[] = new Array<number>(12).fill(0);
      const steps: number[] = new Array<number>(12).fill(0);
      for (let i: number = 0; i < 4; ++i) {
        const p = point();
        for (let k: number = 0; k < 3; ++k) {
          start[3 * i + k] = p[k]!;
          steps[3 * i + k] = (rnd() - 0.5) * reach;
        }
      }
      if (edges && iter % 10 === 0) {
        // Start with nearly parallel, non-collinear directions and let them open.
        for (let k: number = 0; k < 3; ++k) {
          start[3 + k] = start[k]! + (k === 0 ? 0.18 : 0);
          start[9 + k] = start[6 + k]! + start[3 + k]! - start[k]! + (k === 1 ? 0.01 : 0);
        }
      }
      const offset: number = [0.0005, 0.001, 0.002, 0.005, 0.02][Math.floor(rnd() * 5)]!;
      const limit: number = rnd() < 0.5 ? 1 : rnd();
      const d0: number = distance(edges, vertices, start, steps, 0);
      if (!(d0 > offset)) continue;
      // The gap the source keeps: a tenth of the starting separation.
      const gap: number = 0.1 * (d0 - offset);
      const time: number = advanceGarmentPair(edges, vertices, start, steps, offset, limit);
      assert.ok(time >= 0 && time <= limit);
      // Up to the time returned, the pair never reaches its offset.
      for (let sample: number = 0; sample <= 64; ++sample) {
        const sampleTime: number = time * sample / 64;
        assert.ok(distance(edges, vertices, start, steps, sampleTime) > offset,
          `overshoot at ${iter} t=${sampleTime} time=${time}`);
      }
      if (time < limit) {
        ++stopped[edges ? 1 : 0];
        // It stops only where one more conservative advance comes within the gap.
        const near: number = distance(edges, vertices, start, steps, time);
        const advance: number = 0.9 * (near - offset) / bound(edges, steps);
        assert.ok(distance(edges, vertices, start, steps, time + advance) - offset < gap + 1e-12,
          `early stop at ${iter} time=${time}`);
      } else {
        ++passed[edges ? 1 : 0];
        for (let sample: number = 0; sample <= 64; ++sample) {
          const sampleTime: number = limit * sample / 64;
          assert.ok(distance(edges, vertices, start, steps, sampleTime) > offset,
            `missed contact at ${iter} t=${sampleTime}`);
        }
      }
    }
    // Both kinds meet both outcomes, so neither branch goes untested.
    for (const kind of [0, 1])
      assert.ok(stopped[kind]! > 0 && passed[kind]! > 0, JSON.stringify({ stopped, passed }));
  });

  it("admits tangential sweeps at a narrow clearance and catches a tilting face", () => {
    const offset: number = 0.5 - 1e-10;
    const slide: number[] = [0.1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0];
    assert.equal(advanceGarmentPair(false, FIRST, POINTS[0]![1], slide, offset, 1), 1);
    // A grazing approach only clears a prefix. The radial bound alone
    // would take millions of iterations before reaching the reserved gap.
    slide[1] = -5e-9;
    const grazing: number = advanceGarmentPair(false, FIRST, POINTS[0]![1], slide, offset, 1);
    assert.ok(grazing > 0.017 && grazing < 0.02);
    slide[1] = 0;
    slide[3] = 0.1;
    assert.equal(advanceGarmentPair(true, FIRST, EDGES[0]![1], slide, offset, 1), 1);
    slide[7] = 0.25;
    const hit: number = advanceGarmentPair(false, FIRST, POINTS[0]![1], slide, offset, 1);
    assert.ok(hit > 0 && hit < 1e-8);
  });

  it("tracks only closing gaps within a nanometre of each material offset", () => {
    const barrier = prepareGarmentBarrier(0.001);
    for (const offset of [0, 0.001, 0.002]) {
      const pair = { vertices: [0, 1, 2, 3] as const, edges: false, type: 6, offset, parallel: 0 };
      const positions: number[] = [...POINTS[0]![1]];
      positions[1] = offset + 2e-9;
      const far = barrier.trackClosing([pair], positions);
      positions[1] = offset + 5e-10;
      assert.ok(!far());
      const near = barrier.trackClosing([pair], positions);
      assert.ok(!near());
      positions[1] = offset + 2e-10;
      assert.ok(near());
      positions[1] = offset + 9e-10;
      assert.ok(!near());
    }
  });

  it("stops a moving pair before its offset and admits a clear path", () => {
    // Head-on point 0.5 over the face with offset 0.1, closing at the motion
    // bound 1: the first advance takes nine tenths of the free 0.4, and the
    // second would leave less than the gap 0.04, so the step ends at 0.36.
    const point: readonly number[] = POINTS[0]![1];
    const fall: number[] = [0, -1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0];
    const time: number = advanceGarmentPair(false, FIRST, point, fall, 0.1, 1);
    assert.ok(nclose(time, 0.36, 1e-12), String(time));
    assert.equal(advanceGarmentPair(false, FIRST, point, fall, 0.1, 0.2), 0.2);
    // Common translation cannot close any distance.
    assert.equal(advanceGarmentPair(false, FIRST, point, [0, -9, 0, 0, -9, 0, 0, -9, 0, 0, -9, 0], 0.1, 1), 1);
    // Crossing edges 0.5 apart, one lifted at the same bound.
    const cross: readonly number[] = EDGES[0]![1];
    const lift: number[] = [0, 1, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0];
    const touch: number = advanceGarmentPair(true, FIRST, cross, lift, 0.1, 1);
    assert.ok(nclose(touch, 0.36, 1e-12), String(touch));
    // A pair already inside its offset admits no motion.
    assert.equal(advanceGarmentPair(false, FIRST, point, fall, 0.5, 1), 0);
  });

  it("keeps two crossing edges apart that touch their offset to the last bit", () => {
    const offset: number = 0.00025;
    for (let k: number = 0; k < 2000; ++k) {
      const turn: number = 0.3 + 2.5 * k / 2000;
      const lean: number = 0.7 * Math.sin(k);
      const [x, z, tilt] = [0.01 * Math.cos(turn), 0.01 * Math.sin(turn), 0.01 * Math.sin(lean)];
      // The first edge rises along `lean`, and the normal of both leads the second one away.
      const n: number[] = [tilt * z, -0.01 * z, -tilt * x].map((value) => -value);
      const length: number = Math.hypot(...n);
      const [u, v, w] = n.map((value) => value / length);
      const gap: number = offset * (1 + k % 7 * Number.EPSILON);
      const pose: number[] = [
        -0.01, -tilt, 0, 0.01, tilt, 0,
        gap * u! - x, gap * v!, gap * w! - z, gap * u! + x, gap * v!, gap * w! + z,
      ];
      const steps: number[] = [0, 0, 0, 0, 0, 0, ...[0, 1].flatMap(() => [-u! * offset, -v! * offset, -w! * offset])];
      const time: number = advanceGarmentPair(true, FIRST, pose, steps, offset, 1);
      assert.ok(time < 1e-9, `${k}: ${time}`);
    }
  });
});
