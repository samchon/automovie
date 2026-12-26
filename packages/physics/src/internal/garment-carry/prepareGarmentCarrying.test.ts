import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { IAutoMovieGarmentSolver } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, it } from "vitest";

import { prepareGarmentCarrying } from "./prepareGarmentCarrying";
import { prepareGarmentSheet } from "./prepareGarmentSheet";
import { prepareGarmentTouch } from "./prepareGarmentTouch";

/** A grid of `side * side` steps in the plane `Z = height`, outward along `+Z`. */
function grid(side: number, step: number, height: number): { positions: Float64Array; indices: number[] } {
  const [positions, indices]: [number[], number[]] = [[], []];
  for (let j: number = 0; j <= side; ++j)
    for (let i: number = 0; i <= side; ++i) positions.push(step * (i - side / 2), step * (j - side / 2), height);
  for (let j: number = 0; j < side; ++j)
    for (let i: number = 0; i < side; ++i) {
      const a: number = j * (side + 1) + i;
      indices.push(a, a + 1, a + side + 2, a, a + side + 2, a + side + 1);
    }
  return { positions: Float64Array.from(positions), indices };
}

function wear(
  cloth: ReturnType<typeof grid>, under: readonly IAutoMovieGarmentSolver.IObstacle[] = [],
): IAutoMovieGarmentSolver.ICarried {
  return {
    ...cloth, under, clearance: 0.001, stretch: 0.5, held: [], ties: [],
    flat: cloth.indices.map((row) => ({ x: cloth.positions[3 * row]!, y: cloth.positions[3 * row + 1]! })),
  };
}

/** Sides of a tube. */
const SIDES: number = 12;

/**
 * A tube along `+X` with rings 2.5 mm apart, which may bend by 85 and 45 degrees about `Z`.
 *
 * Each bend is an arc round a middle 25 and 50 mm along the tube, wide enough that its inner side does not fold.
 */
function tube(radius: number, first: number, last: number, bent: boolean): ReturnType<typeof grid> & { flat: { x: number; y: number }[] } {
  const step: number = 0.0025;
  const turnAt = (along: number): number => bent
    ? ([[0.025, 85, 0.016], [0.05, 45, 0.01]] as const).reduce((sum, [middle, degrees, wide]) =>
      sum + degrees * Math.PI / 180 * Math.min(1, Math.max(0, (along - middle) / wide + 1 / 2)), 0)
    : 0;
  const [positions, indices, flat]: [number[], number[], { x: number; y: number }[]] = [[], [], []];
  let [x, y]: [number, number] = [0, 0];
  for (let ring: number = 0; ring <= last; ++ring) {
    const turn: number = turnAt(ring * step);
    if (ring >= first)
      for (let side: number = 0; side < SIDES; ++side) {
        const angle: number = 2 * Math.PI * side / SIDES;
        const out: number = radius * AutoMovieGeometryMath.cos(angle);
        positions.push(x - out * AutoMovieGeometryMath.sin(turn), y + out * AutoMovieGeometryMath.cos(turn),
          radius * AutoMovieGeometryMath.sin(angle));
        if (ring === last) continue;
        const row = (along: number, round: number): number => (ring - first + along) * SIDES + (side + round) % SIDES;
        for (const [along, round] of [[0, 0], [0, 1], [1, 1], [0, 0], [1, 1], [1, 0]] as const) {
          indices.push(row(along, round));
          flat.push({ x: (ring + along) * step, y: (side + round) * 2 * radius * AutoMovieGeometryMath.sin(Math.PI / SIDES) });
        }
      }
    const next: number = turnAt((ring + 0.5) * step);
    x += step * AutoMovieGeometryMath.cos(next);
    y += step * AutoMovieGeometryMath.sin(next);
  }
  return { positions: Float64Array.from(positions), indices, flat };
}

const skin = grid(20, 0.02, 0);
const lower = grid(8, 0.02, 0.003);
const upper = grid(8, 0.02, 0.006);
/** Wider than the cloth over it, whose rim so lies on it as well. */
const wide = grid(10, 0.02, 0.003);

describe("garment carrying", () => {
  it("keeps the shared diagonal of an open sheet distinct from its free edges", (): void => {
    const failures: number[][] = [];
    for (const step of [0.125, 2])
      for (const diagonal of [[0, 1, 3, 0, 3, 2], [0, 1, 2, 1, 3, 2]])
        for (const orientation of [1, -1]) {
          const indices = orientation === 1 ? diagonal : diagonal.slice().reverse();
          const { positions } = grid(1, step, 0);
          const touch = prepareGarmentTouch(prepareGarmentSheet([3, 3, 0, ...indices], 4), positions);
          const place: Float64Array = new Float64Array(6);
          const reach: number = step / 2;
          for (const side of [1, -1]) {
            const z: number = side * step / 16;
            for (const [x, y] of [[0, 0], [0, step / 4], [step / 2, 0], [step, step]] as const) {
              const face = touch.own(x, y, z);
              const local = touch.near(face, x, y, z, place);
              const global = touch.any(x, y, z, reach, place);
              if (x >= step / 2) {
                assert.equal(local, Infinity);
                assert.equal(global, Infinity);
              } else if (Math.abs(local - orientation * z) > 1e-12 || Math.abs(global - orientation * z) > 1e-12)
                failures.push([step, indices[2]!, orientation, side, x, y, local, global]);
            }
          }
        }
    assert.deepEqual(failures, []);
  });

  it("supports cloth over either diagonal even when every corner is on the rim", (): void => {
    const failures: number[][] = [];
    const carrier = prepareGarmentCarrying(skin);
    assert.ok(carrier.success);
    for (const indices of [[0, 1, 3, 0, 3, 2], [0, 1, 2, 1, 3, 2]]) {
      const beneath = { ...grid(1, 0.25, 0.003), indices, clearance: 0.001 };
      const cloth = grid(2, 0.03125, 0.006);
      const bound = carrier.value.bind(wear(cloth, [beneath]));
      assert.ok(bound.success);
      const first = bound.value([beneath.positions]);
      const raised = grid(1, 0.25, 0.01);
      const moved = bound.value([raised.positions]);
      assert.deepEqual(bound.value([beneath.positions]), first);
      assert.deepEqual(bound.value([raised.positions]), moved);
      for (let i = 2; i < moved.length; i += 3) {
        assert.ok(Math.abs(first[i]! - 0.006) < 1e-6);
        if (moved[i]! < 0.011 - 1e-6) failures.push([indices[2]!, i, moved[i]!]);
      }
    }
    assert.deepEqual(failures, []);
  });

  it("carries by the thickness of each facing piece without charging the base twice", (): void => {
    const failures: number[][] = [];
    const carrier = prepareGarmentCarrying(skin);
    assert.ok(carrier.success);
    const step: number = 1 / 1024;
    const support = grid(6, 0.03125, 4 * step);
    const cloth = grid(2, 0.015625, 16 * step);
    const posed = grid(6, 0.03125, 15 * step);
    for (const below of [2, 10])
      for (const above of [2, 10]) {
        const under = {
          ...support,
          clearance: 2 * step,
          thickness: { base: 2 * step, faces: new Float64Array(support.indices.length / 3).fill(below * step) },
        };
        const top = {
          ...wear(cloth, [under]),
          clearance: 6 * step,
          thickness: { base: 2 * step, faces: new Float64Array(cloth.indices.length / 3).fill(above * step) },
        };
        const bound = carrier.value.bind(top);
        assert.ok(bound.success);
        const neutral = bound.value([support.positions]);
        const moved = bound.value([posed.positions]);
        assert.deepEqual(bound.value([support.positions]), neutral);
        assert.deepEqual(bound.value([posed.positions]), moved);
        for (let i: number = 2; i < moved.length; i += 3) {
          assert.ok(Math.abs(neutral[i]! - 16 * step) < 1e-6);
          const rise: number = moved[i]! - 15 * step;
          const required: number = step * (below + above) / 2;
          if (rise < required - 1e-6 || rise > required + 0.001 + 1e-6)
            failures.push([below, above, i, rise]);
        }
      }
    assert.deepEqual(failures, []);
  });

  it("carries a cloth with a skin that turns, and leaves it at rest on the neutral one", () => {
    const carrier = prepareGarmentCarrying(skin);
    assert.ok(carrier.success);
    const bound = carrier.value.bind(wear(lower));
    assert.ok(bound.success);
    for (const turned of [false, true]) {
      const turn = (p: ArrayLike<number>): number[] => Array.from({ length: p.length }, (_, i) =>
        turned ? p[i - i % 3 + (i + 1) % 3]! + 1 : p[i]!);
      carrier.value.pose(turn(skin.positions));
      const expected = turn(lower.positions);
      for (const [i, value] of bound.value([]).entries()) assert.ok(Math.abs(value - expected[i]!) < 1e-6);
    }
  });

  it("rests on the pose of the cloth beneath it", () => {
    const carrier = prepareGarmentCarrying(skin);
    assert.ok(carrier.success);
    const bound = carrier.value.bind(wear(upper, [{ ...wide, clearance: 0.001 }]));
    assert.ok(bound.success);
    // The cloth beneath rises above the place to which the skin carries this one.
    const raised = wide.positions.map((value, i) => i % 3 === 2 ? 0.01 : value);
    const places = bound.value([raised]);
    for (let i: number = 2; i < places.length; i += 3) assert.ok(places[i]! > 0.0109, `${places[i]}`);
  });

  it("keeps a moving lower layer underneath even when it started well away", (): void => {
    const failures: number[][] = [];
    for (const height of [0.062, 0.064, 0.067]) {
      const top = grid(4, 0.02, height);
      const gap: number = 0.001;
      const carrier = prepareGarmentCarrying(skin);
      assert.ok(carrier.success);
      const bound = carrier.value.bind(wear(top, [{ ...wide, clearance: gap }]));
      assert.ok(bound.success);
      // The limits at the raised pose do not depend on the original spacing.
      const base: Float64Array = wide.positions;
      const raised: Float64Array = base.map((v, i) => i % 3 === 2 ? height + 0.004 : v);
      const far: Float64Array = base.map((v, i) => i % 3 === 2 ? v / 2 : v);
      const pose: Float64Array = bound.value([raised]);
      const restored: Float64Array = bound.value([base]);
      assert.deepEqual(bound.value([far]), restored);
      assert.deepEqual(bound.value([raised]), pose);
      assert.deepEqual(bound.value([base]), restored);
      let least: number = Infinity;
      for (let i: number = 2; i < pose.length; i += 3) {
        assert.ok(Math.abs(restored[i]! - height) < 1e-6);
        least = Math.min(least, pose[i]! - raised[2]!);
      }
      if (least < gap - 1e-6) failures.push([height - base[2]!, least]);
    }
    assert.deepEqual(failures, []);
  });

  it("keeps clearance to a lower piece that slides under a previously uncovered region", (): void => {
    const carrier = prepareGarmentCarrying(skin);
    assert.ok(carrier.success);
    const cloth = grid(4, 0.02, 0.006);
    // The nearest point on this piece is initially on a free border.
    const from = { ...wide, positions: wide.positions.map((v, i) => i % 3 === 0 ? v + 0.18 : v) };
    const bound = carrier.value.bind(wear(cloth, [{ ...from, clearance: 0.001 }]));
    assert.ok(bound.success);
    const raised = Float32Array.from(wide.positions, (v, i) => i % 3 === 2 ? 0.01 : v);
    const original = bound.value([from.positions]);
    const moved = bound.value([raised]);
    assert.deepEqual(bound.value([from.positions]), original);
    assert.deepEqual(bound.value([raised]), moved);
    for (let i: number = 2; i < moved.length; i += 3) {
      assert.ok(Math.abs(original[i]! - 0.006) < 1e-6);
      assert.ok(moved[i]! - raised[2]! >= 0.001 - 1e-6, String([i, moved[i], raised[2]]));
    }
  });

  it("carries a narrow sleeve round two sharp bends and past a tube beside it", (): void => {
    const sleeve = tube(0.01, 2, 28, false);
    const worn = [false, true].map((beside): Float64Array => {
      const at = (bent: boolean): Float64Array => {
        const own: Float64Array = tube(0.0085, 0, 30, bent).positions;
        const other: Float64Array = tube(0.0085, 0, 30, false).positions.map((v, i) => i % 3 === 2 ? v + 0.021 : v);
        return beside ? Float64Array.of(...own, ...other) : own;
      };
      const { indices, positions } = tube(0.0085, 0, 30, false);
      const carrier = prepareGarmentCarrying({
        positions: at(false),
        indices: beside ? [...indices, ...indices.map((row) => row + positions.length / 3)] : indices,
      });
      assert.ok(carrier.success);
      const bound = carrier.value.bind({ ...wear(sleeve), flat: sleeve.flat });
      assert.ok(bound.success);
      carrier.value.pose(at(true));
      return bound.value([]);
    });
    const [alone, near]: Float64Array[] = worn;
    // The other tube only changes when the rounds end, so both agree far within the clearance. A place that followed it
    // would be off by centimetres.
    for (const [i, value] of near!.entries()) assert.ok(Math.abs(value - alone![i]!) < 1e-4, `${i}: ${value - alone![i]!}`);

    const bent = tube(0.0085, 0, 30, true);
    const touch = prepareGarmentTouch(prepareGarmentSheet(bent.indices, bent.positions.length / 3), bent.positions);
    const place: Float64Array = new Float64Array(8);
    const gaps: number[] = [];
    for (let i: number = 0; i < alone!.length; i += 3) gaps.push(touch.any(alone![i]!, alone![i + 1]!, alone![i + 2]!, 0.01, place));
    assert.ok(Math.min(...gaps) >= 0.001 - 1e-6 && Math.max(...gaps) <= 0.003, `${Math.min(...gaps)} to ${Math.max(...gaps)}`);
    // The last segment has turned by both bends.
    const middle = (ring: number, axis: number): number =>
      Array.from({ length: SIDES }, (_, side) => alone![3 * (ring * SIDES + side) + axis]! / SIDES).reduce((a, b) => a + b);
    const [x, y]: [number, number] = [middle(26, 0) - middle(23, 0), middle(26, 1) - middle(23, 1)];
    const turn: number = 130 * Math.PI / 180;
    const along: number = (x * AutoMovieGeometryMath.cos(turn) + y * AutoMovieGeometryMath.sin(turn)) / AutoMovieGeometryMath.hypot(x, y);
    assert.ok(along > AutoMovieGeometryMath.cos(5 * Math.PI / 180), `${along}`);
  });

  it("tells a skin without a face", () => {
    assert.equal(prepareGarmentCarrying({ positions: skin.positions, indices: [] }).success, false);
  });
});
