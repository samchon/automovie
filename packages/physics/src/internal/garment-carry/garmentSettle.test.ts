import { AutoMovieGeometryMath, AutoMovieGeometryMeshCrossingQuery, AutoMovieGeometryMeshFollow } from "@automovie/geometry";
import type { IAutoMovieVector2 } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, it } from "vitest";

import { fabric } from "../test/garmentPatch";
import type { IGarmentTouch } from "./IGarmentTouch";
import { limitGarmentFace } from "./limitGarmentFace";
import { measureGarmentStretch } from "./measureGarmentStretch";
import { prepareGarmentFaceLimit } from "./prepareGarmentFaceLimit";
import { prepareGarmentRows } from "./prepareGarmentRows";
import { prepareGarmentSettle } from "./prepareGarmentSettle";
import { prepareGarmentTouch } from "./prepareGarmentTouch";

/** A grid of `side * side` unit steps in the plane `Z = height`, outward along `+Z`. */
function grid(side: number, step: number, height: (x: number, y: number) => number): { positions: Float64Array; indices: number[] } {
  const positions: number[] = [];
  const indices: number[] = [];
  for (let j: number = 0; j <= side; ++j)
    for (let i: number = 0; i <= side; ++i) {
      const [x, y] = [step * (i - side / 2), step * (j - side / 2)];
      positions.push(x, y, height(x, y));
    }
  for (let j: number = 0; j < side; ++j)
    for (let i: number = 0; i < side; ++i) {
      const a: number = j * (side + 1) + i;
      indices.push(a, a + 1, a + side + 2, a, a + side + 2, a + side + 1);
    }
  return { positions: Float64Array.from(positions), indices };
}

const skin = grid(40, 0.01, () => 0);
const cloth = grid(8, 0.02, () => 0.003);

function touchOf({ positions, indices }: { positions: Float64Array; indices: number[] }): IGarmentTouch {
  return prepareGarmentTouch(AutoMovieGeometryMeshFollow.prepareSheet(indices, positions.length / 3), positions);
}

/** The pattern of a grid whose cloth is worn at `worn` times its flat size. */
function patternOf({ positions, indices }: { positions: Float64Array; indices: number[] }, worn: number = 1): IAutoMovieVector2[] {
  return indices.map((row) => ({ x: positions[3 * row]! / worn, y: positions[3 * row + 1]! / worn }));
}

function longest(from: Float64Array, to: Float64Array, indices: readonly number[]): number {
  const length = (p: Float64Array, a: number, b: number): number =>
    AutoMovieGeometryMath.hypot(p[3 * a]! - p[3 * b]!, p[3 * a + 1]! - p[3 * b + 1]!, p[3 * a + 2]! - p[3 * b + 2]!);
  return Math.max(...indices.map((a, i) => {
    const b: number = indices[i % 3 === 2 ? i - 2 : i + 1]!;
    return length(to, a, b) / length(from, a, b);
  }));
}

describe("garment sheet", () => {
  it("reads the connections only once as a crossing spreads, keeping each row once in cloth order", () => {
    let reads: number = 0;
    const faces = prepareGarmentRows(6, {
      length: 9, 0: 1, 1: 2, 2: 3, 3: 0, 4: 2, 5: 4, 6: 1, 7: 3,
      get 8(): number {
        ++reads;
        return 5;
      },
    }, 3);
    const sides = prepareGarmentRows(6, [1, 3, 2, 1, 0, 4, 4, 5], 2);
    const group = new Set([4]);
    assert.deepEqual([...faces(group)], [1]);
    assert.deepEqual([...sides(group)], [2, 3]);
    group.add(2);
    assert.deepEqual([...faces(group)], [0, 1]);
    assert.deepEqual([...sides(group)], [1, 2, 3]);
    group.add(1);
    assert.deepEqual([...faces(group)], [0, 1, 2]);
    assert.equal(reads, 1);
  });

  it("joins the faces round a row, marks the free edge and leaves out a face with a repeated row", () => {
    const sheet: AutoMovieGeometryMeshFollow.ISheet = AutoMovieGeometryMeshFollow.prepareSheet([0, 1, 2, 0, 2, 3, 0, 3, 4, 0, 4, 1, 1, 1, 2], 5);
    assert.equal(sheet.indices.length, 12);
    const round = (row: number): number[] => [...sheet.faces.slice(sheet.starts[row], sheet.starts[row + 1])];
    assert.deepEqual(round(0), [0, 1, 2, 3]);
    assert.deepEqual(round(3), [1, 2]);
    assert.deepEqual([...sheet.rim], [0, 1, 1, 1, 1]);
  });
});

it("a stitch between rigidly translated panels admits both tolerance edges and repairs compression", () => {
  const c = 1 / 256;
  const chart = Float64Array.of(
    0, 0, 0, -4 * c, 0, 0, 0, -4 * c, 0,
    2 * c, 0, 0, 6 * c, 0, 0, 2 * c, 4 * c, 0,
  );
  const indices = [0, 1, 2, 3, 4, 5];
  const prepare = () => prepareGarmentSettle({
    chart, fabric, indices, flat: patternOf({ positions: chart, indices }),
    held: [0, 1, 2], ties: [[0, 3]], stretch: 0.5, tolerance: c, under: [],
  });
  const shared = prepare();
  assert.deepEqual(shared.errors, []);
  for (const length of [c, 3 * c, c / 2, 4 * c, 2 * c, c / 2]) {
    const before = chart.slice();
    for (const i of [9, 12, 15]) before[i] += length - 2 * c;
    const pose = before.slice();
    const fresh = before.slice();
    const residual = shared.settle(pose);
    assert.equal(residual, prepare().settle(fresh));
    assert.deepEqual(pose, fresh);
    assert.deepEqual(pose.slice(0, 9), chart.slice(0, 9));
    const miss = Math.abs(Math.hypot(pose[9]!, pose[10]!, pose[11]!) - 2 * c);
    assert.ok(residual >= miss - 1e-15);
    if (Math.abs(length - 2 * c) <= c) assert.deepEqual(pose, before);
    else assert.ok(miss < Math.abs(length - 2 * c), `${length} left ${miss}`);
  }
});
describe("garment touch", () => {
  // Two consistently oriented triangles meet along the y axis. At
  // (0,0,h) the left squared distance is h². The right projection is
  // interior for s > 0 and its squared distance is h² / (1 + s²).
  function folded(s: number, reversed: boolean) {
    const left = [0, 1, 2], right = [0, 3, 1];
    return touchOf({
      positions: Float64Array.of(0, -1, 0, 0, 1, 0, -1, 0, 0, 1, 0, s),
      indices: reversed ? [...right, ...left] : [...left, ...right],
    });
  }

  it("keeps an interior projection inside a downward-rounded squared watch", () => {
    const h = 1 + 2 ** -52;
    // h² exceeds the rounded square by 2^-104. The slope reduces
    // the true square by less than 2^-107, leaving it above that cutoff.
    assert.equal(h * h, 1 + 2 ** -51);
    for (const reversed of [false, true]) {
      const touch = folded(2 ** -54, reversed);
      const place = new Float64Array(8);
      assert.equal(touch.any(0, 0, h, 1, place), Infinity);
      assert.equal(touch.any(0, 0, h, h, place), h);
      assert.equal(place[7], reversed ? 0 : 1);
    }
  });

  it("rejects either side beyond the unsquared watch even when the broad square admits it", () => {
    const reach = 1 + 2 ** -52;
    const delta = 2 ** -55;
    // Both distances round to reach. The outer square is still below
    // 1 + 3 * 2^-52, the outward binary64 bound for reach squared.
    const actual: number[] = [];
    for (const side of [1, -1]) for (const offset of [delta, 0, -delta]) {
      const z = side * offset;
      const touch = touchOf({
        positions: Float64Array.of(-1, -1, z, 1, -1, z, 0, 1, z),
        indices: [0, 1, 2],
      });
      const place = new Float64Array(8);
      actual.push(touch.any(0, 0, side * reach, reach, place));
    }
    assert.deepEqual(actual, [reach, Infinity, Infinity, -reach, Infinity, Infinity]);
  });

  it("keeps a lower support admitted when its distance rounds back to the watch", () => {
    // The sample projects onto the horizontal face. The adjacent face
    // tilts its interpolated normal, so the normal gap is strictly below
    // one even though the Euclidean distance rounds to one.
    const indices = [0, 1, 2];
    const chart = Float64Array.of(-1 / 8, 0, 2, -7 / 64, 0, 2, -1 / 8, 1 / 64, 2);
    const initial = chart.map((value, i) => i % 3 === 2 ? 1 : value);
    const run = (z: number) => {
      const touch = touchOf({
        positions: Float64Array.of(0, -1, z, 0, 1, z, -1, 0, z, 1, 0, -1),
        indices: [0, 1, 2, 0, 3, 1],
      });
      const place = new Float64Array(8);
      assert.equal(touch.any(-1 / 8, 0, 1, 1, place), z > 0 ? 1 : Infinity);
      const sheet = prepareGarmentSettle({
        chart, indices, flat: patternOf({ positions: chart, indices }),
        fabric: { ...fabric, thickness: 1 / 8 }, stretch: 0.5,
        held: [0, 1, 2], ties: [],
        under: [{ touch: touchOf(grid(2, 1, () => -2)), gap: 0, solid: true }],
      });
      assert.deepEqual(sheet.errors, []);
      sheet.addLayer(touch, 7 / 8);
      const result = initial.slice();
      sheet.settle(result);
      return result;
    };
    assert.deepEqual(run(0), initial);
    assert.deepEqual(run(-(2 ** -55)), initial);
    assert.ok(run(2 ** -55)[2]! > 1);
  });

  it("orders capped adjacent corners at squared gaps one and one plus 2^-60", () => {
    for (const reversed of [false, true]) for (const y of [0, 2 ** -30]) {
      // The first two faces share the edge from (1,1,0) to (1,0,1).
      // Cap both third vertices so the rim rule does not discard the
      // winning corner. Caps have x >= 1 and follow both faces in ties.
      const a = [0, 1, 2], b = [1, 0, 3];
      const touch = touchOf({
        positions: Float64Array.of(1, 1, 0, 1, 0, 1, 1, y, 0, 1, 0, 0, 2, 1, 1, 2, 1, 1),
        indices: [...(reversed ? [...b, ...a] : [...a, ...b]), 0, 2, 4, 2, 1, 4, 1, 3, 5, 3, 0, 5],
      });
      const place = new Float64Array(8);
      const nearest = y === 0 || reversed ? 0 : 1;
      assert.equal(touch.any(0, 0, 0, 1, place), Infinity);
      assert.equal(Math.abs(touch.any(0, 0, 0, 2, place)), 1);
      assert.equal(place[7], nearest);
      for (const from of [0, 1]) {
        assert.equal(Math.abs(touch.near(from, 0, 0, 0, place)), 1);
        assert.equal(place[7], nearest);
        assert.equal(place[1], 0);
      }
    }
  });

  it("orders neighboring faces by the true distance when both squares round to one", () => {
    for (const reversed of [false, true]) for (const slope of [0, 2 ** -28]) {
      const touch = folded(slope, reversed);
      const place = new Float64Array(8);
      const nearest = slope === 0 || reversed ? 0 : 1;
      assert.equal(touch.any(0, 0, 1, 2, place), 1);
      assert.equal(place[7], nearest);
      for (const from of [0, 1]) {
        assert.equal(touch.near(from, 0, 0, 1, place), 1);
        assert.equal(place[7], nearest);
      }
    }
  });

  it("orders the two offset gaps locally and admits the radius before ranking offsets", () => {
    // The right plane saves 1 - 1/sqrt(1+2^-56), strictly between
    // 2^-58 and 2^-56. Both distances and both adjusted gaps round to 1.
    for (const reversed of [false, true]) {
      const left = reversed ? 1 : 0;
      const indices = reversed ? [0, 3, 1, 0, 1, 2] : [0, 1, 2, 0, 3, 1];
      const sheet = AutoMovieGeometryMeshFollow.prepareSheet(indices, 4);
      const positions = Float64Array.of(0, -1, 0, 0, 1, 0, -1, 0, 0, 1, 0, 2 ** -28);
      const base = 2 ** -12;
      for (const offset of [2 ** -58, 2 ** -56]) {
        const faces = Float64Array.of(base, base);
        faces[left] = base + 2 * offset;
        const touch = prepareGarmentTouch(sheet, positions, { base, faces });
        const place = new Float64Array(8);
        const winner = offset === 2 ** -58 ? 1 - left : left;
        for (const from of [0, 1]) {
          assert.equal(touch.near(from, 0, 0, 1, place), 1);
          assert.equal(place[7], winner);
        }
        assert.equal(touch.any(0, 0, 1, 2, place), 1);
        assert.equal(place[7], winner);
        assert.equal(touch.any(0, 0, 1, 1, place), 1);
        assert.equal(place[7], 1 - left);
      }
    }
  });

  it("signs the distance by the side of the surface and names the place below", () => {
    const touch = touchOf(skin);
    const place = new Float64Array(6);
    const own = touch.own(0.012, 0.003, 0.02);
    assert.ok(Math.abs(touch.near(own, 0.034, 0.003, 0.02, place) - 0.02) < 1e-12);
    assert.deepEqual([...place].map((value) => Math.round(1e6 * value) / 1e6), [0.034, 0.003, 0, 0, 0, 1]);
    assert.ok(Math.abs(touch.near(own, 0.012, 0.003, -0.01, place) + 0.01) < 1e-12);
  });

  it("bears nothing past a free edge and reads nothing beyond its reach", () => {
    const touch = touchOf(skin);
    const place = new Float64Array(6);
    assert.equal(touch.near(touch.own(0.19, 0, 0.01), 0.25, 0, 0.01, place), Infinity);
    assert.equal(touch.any(0, 0, 0.05, 0.03, place), Infinity);
    assert.ok(Math.abs(touch.any(0, 0, 0.02, 0.03, place) - 0.02) < 1e-12);
  });

  it("keeps to the skin that hangs together with its own face, where another limb lies nearer", () => {
    // Two walls that face each other over 10 mm and join in a floor 60 mm below.
    const rows: number[] = [];
    for (const [x, z] of [[-0.005, 0.06], [-0.005, 0.04], [-0.005, 0.02], [-0.005, 0], [0.005, 0], [0.005, 0.02], [0.005, 0.04], [0.005, 0.06]] as const)
      rows.push(x, 0, z, x, 0.05, z);
    const indices: number[] = [];
    for (let i: number = 0; i < 14; i += 2) indices.push(i, i + 2, i + 3, i, i + 3, i + 1);
    const pit = { positions: Float64Array.from(rows), indices };
    const touch = touchOf(pit);
    const place = new Float64Array(6);
    const own = touch.own(-0.004, 0.025, 0.045);
    assert.ok(Math.abs(Math.abs(touch.near(own, 0.003, 0.025, 0.045, place)) - 0.008) < 1e-12);
    assert.ok(Math.abs(place[0]! + 0.005) < 1e-12);
    assert.ok(Math.abs(Math.abs(touch.any(0.003, 0.025, 0.045, 0.03, place)) - 0.002) < 1e-12);
    assert.ok(Math.abs(place[0]! - 0.005) < 1e-12);
  });
});

describe("garment face limit", () => {
  const flat = [{ x: 0, y: 0 }, { x: 0.02, y: 0 }, { x: 0.005, y: 0.015 }] as const;
  // The pattern drawn out by 1.8 along (0.6, 0.8) and pressed to 0.9 across it, in a plane of space.
  const draw = (most: number, least: number): Float64Array => Float64Array.from(flat.flatMap(({ x, y }) => {
    const [along, across] = [most * (0.6 * x + 0.8 * y), least * (0.6 * y - 0.8 * x)];
    return [0.6 * along - 0.8 * across, 0.3, 0.8 * along + 0.6 * across];
  }));
  const face = prepareGarmentFaceLimit(draw(1, 1), [0, 1, 2], flat, 0.5)!;

  it("reads the greatest and the least stretch in any direction of the pattern", () => {
    const { most, least } = measureGarmentStretch(draw(1.8, 0.9), face);
    assert.ok(Math.abs(most - 1.8) < 1e-12 && Math.abs(least - 0.9) < 1e-12);
  });

  it("shortens only the direction that is too long, and keeps the middle of the face", () => {
    const positions = draw(1.8, 0.9);
    limitGarmentFace(positions, face);
    const { most, least } = measureGarmentStretch(positions, face);
    assert.ok(most <= 1.5 && most > 1.45, `${most}`);
    assert.ok(Math.abs(least - 0.9) < 1e-12);
    const before = draw(1.8, 0.9);
    for (let axis: number = 0; axis < 3; ++axis) {
      const middle = (p: Float64Array): number => p[axis]! + p[axis + 3]! + p[axis + 6]!;
      assert.ok(Math.abs(middle(positions) - middle(before)) < 1e-12);
    }
  });

  it("leaves a face within its limit, and one that was worn beyond it", () => {
    const within = draw(1.4, 1.2);
    limitGarmentFace(within, face);
    assert.deepEqual(within, draw(1.4, 1.2));
    const worn = draw(1.7, 1);
    limitGarmentFace(worn, prepareGarmentFaceLimit(draw(1.7, 1), [0, 1, 2], flat, 0.5)!);
    assert.deepEqual(worn, draw(1.7, 1));
  });

  it("has no limit for a face without area on its pattern", () => {
    assert.equal(prepareGarmentFaceLimit(draw(1, 1), [0, 1, 2], [flat[0], flat[1], flat[1]], 0.5), null);
  });
});

describe("garment settle", () => {
  it("a posed pair of disjoint panels keeps its sides when a rigid turn takes one through the other", () => {
    const d = 1 / 32;
    const z = 2 * d;
    const chart = Float64Array.of(-d, -d, z, d, -d, z, 0, d, z, 2 * d, -d, z, 4 * d, -d, z, 3 * d, d, z);
    const indices = [0, 1, 2, 3, 4, 5];
    const test = AutoMovieGeometryMeshCrossingQuery.prepareSelf({
      positions: Array.from(chart), indices, normals: null, uvs: null, skin: null,
    });
    const { settle } = prepareGarmentSettle({
      fabric,
      chart, indices, flat: patternOf({ positions: chart, indices }), stretch: 0.5,
      held: [], ties: [], thickness: { base: d / 32 },
      under: [{ touch: touchOf(skin), gap: d / 32, solid: true }],
    });
    const pose = chart.slice();
    pose.set([0, -d / 2, z - d, 0, -d / 2, z + d, 0, 3 * d / 2, z], 9);
    assert.equal(test(chart).crossings.length, 0);
    assert.equal(test(pose).crossings.length, 1);
    const left: number[][] = [];
    settle(pose, (...pair) => left.push(pair));
    assert.equal(test(pose).crossings.length, 0);
    assert.deepEqual(left, []);
    assert.ok(longest(chart, pose, indices) <= 1.5);
    const rest = chart.slice();
    settle(rest);
    assert.deepEqual(rest, chart);
  });

  it("restores support under a separate panel pushed by a local crossing", () => {
    // Two opposite faces stay together, so only those two enter the crossing
    // patch. Their thickness pushes the small triangle below them off its plane.
    const gap: number = 1 / 1024;
    const z: number = 1.5 * gap;
    const chart = Float64Array.of(
      -0.06, -0.06, z, 0.06, -0.06, z, 0, 0.06, z,
      -0.01, -0.01, gap, 0.01, -0.01, gap, 0, 0.01, gap,
    );
    const indices = [0, 1, 2, 0, 2, 1, 3, 4, 5];
    const support = touchOf(skin);
    let below: number = 0;
    const { settle } = prepareGarmentSettle({
      fabric,
      chart, indices, flat: patternOf({ positions: chart, indices }), stretch: 0.5,
      held: [], ties: [], thickness: { base: gap },
      under: [{ solid: true, gap, touch: {
        ...support,
        near(face, x, y, height, place): number {
          if (height < gap / 2 && Math.abs(x) < 0.02 && Math.abs(y) < 0.02) ++below;
          return support.near(face, x, y, height, place);
        },
      } }],
    });
    const pose = chart.slice();
    const reports: number[][] = [];
    settle(pose, (...pair) => reports.push(pair));
    assert.deepEqual(reports, [[0, 1]]);
    assert.ok(below > 0);
    for (const i of [11, 14, 17]) assert.ok(pose[i]! >= gap - 1e-12);
  });

  it("tells the faces that it cannot part, since they stand on the same three points", () => {
    const chart = Float64Array.of(-0.03, -0.03, 0.05, 0.03, -0.03, 0.05, 0, 0.03, 0.05);
    const indices = [0, 1, 2, 0, 2, 1];
    const left: number[][] = [];
    prepareGarmentSettle({
      fabric,
      chart, indices, flat: patternOf({ positions: chart, indices }), stretch: 0.5, held: [], ties: [], thickness: { base: 0.001 },
      under: [{ touch: touchOf(skin), gap: 0.001, solid: true }],
    }).settle(chart.slice(), (...pair) => left.push(pair));
    assert.deepEqual(left, [[0, 1]]);
  });

  it("a sheet of many faces on a skin that bends into waves stays clear of itself", () => {
    const sheet = grid(40, 0.0095, () => 0.003);
    const wave = (x: number): number => 0.02 * AutoMovieGeometryMath.sin(10 * Math.PI * x);
    const support = touchOf(skin);
    const { settle: run } = prepareGarmentSettle({
      fabric,
      chart: sheet.positions, indices: sheet.indices, flat: patternOf(sheet), stretch: 0.5, held: [], ties: [],
      thickness: { base: 0.001 }, under: [{ touch: support, gap: 0.001, solid: true }],
    });
    const meet = AutoMovieGeometryMeshCrossingQuery.prepareSelf({
      positions: Array.from(sheet.positions), indices: sheet.indices, normals: null, uvs: null, skin: null,
    });
    support.pose(grid(40, 0.01, wave).positions);
    const positions = sheet.positions.map((value, i) => i % 3 === 2 ? value + wave(sheet.positions[i - 2]!) : value);
    const left: number[][] = [];
    run(positions, (...pair) => left.push(pair));
    assert.deepEqual(meet(positions).crossings, []);
    assert.deepEqual(left, []);
    assert.ok(longest(sheet.positions, positions, sheet.indices) <= 1.5);
  });

  it("a bump between the samples of a posed face stays below the sheet", () => {
    const step = 1 / 256;
    const base = grid(40, step, () => 0);
    const support = touchOf(base);
    const posed = grid(40, step, (x, y) => x === -step * 8 && y === -step * 8 ? 2 * step : 0);
    const p = 16 * step;
    const chart = Float64Array.of(-p, -p, step, p, -p, step, -p, p, step);
    const indices = [0, 1, 2];
    const { settle } = prepareGarmentSettle({
      fabric,
      chart, indices, flat: patternOf({ positions: chart, indices }), stretch: 0.5,
      held: [], ties: [], thickness: { base: step / 4 },
      under: [{ touch: support, gap: step / 4, solid: true }],
    });
    const mesh = ({ positions, indices }: ReturnType<typeof grid>) => ({
      positions: Array.from(positions), indices, normals: null, uvs: null, skin: null,
    });
    const read = AutoMovieGeometryMeshCrossingQuery.prepare(mesh(posed));
    const cloth = chart.slice();
    assert.ok(read.measure(mesh({ positions: cloth, indices }), { allPairs: true }).length > 0);
    support.pose(posed.positions);
    settle(cloth);
    assert.equal(read.measure(mesh({ positions: cloth, indices }), { allPairs: true }).length, 0);
    assert.ok(longest(chart, cloth, indices) <= 1.5);
    support.pose(base.positions);
    const rest = chart.slice();
    settle(rest);
    assert.deepEqual(rest, chart);
  });

  const { settle } = prepareGarmentSettle({
    fabric,
    chart: cloth.positions, indices: cloth.indices, flat: patternOf(cloth), stretch: 0.5, held: [], ties: [],
    under: [{ touch: touchOf(skin), gap: 0.001, solid: true }],
  });

  it("leaves a cloth at rest where it was worn, also where that is closer than its gap", () => {
    for (const height of [0.003, 0.0004]) {
      const { positions: chart, indices } = grid(8, 0.02, () => height);
      const positions = chart.slice();
      prepareGarmentSettle({
        fabric,
        chart, indices, flat: patternOf({ positions: chart, indices }), stretch: 0.5, held: [], ties: [], under: [{ touch: touchOf(skin), gap: 0.001, solid: true }],
      }).settle(positions);
      for (const [i, value] of positions.entries()) assert.ok(Math.abs(value - chart[i]!) < 1e-12);
    }
  });

  it("brings stretched edges back towards their length", () => {
    const positions = cloth.positions.map((value, i) => i % 3 === 2 ? value : 1.3 * value);
    settle(positions);
    assert.ok(longest(cloth.positions, positions, cloth.indices) < 1.01);
  });

  it("lets cloth that was worn stretched draw together without a fold where the skin shortens", () => {
    const settleTight = (worn: number): Float64Array => {
      const positions = cloth.positions.map((value, i) => i % 3 === 0 ? 0.85 * value : value);
      // A ripple that pressed cloth grows into a fold.
      for (let i: number = 0; i < positions.length; i += 3)
        positions[i + 2]! += 0.0005 * (1 + AutoMovieGeometryMath.cos(positions[i]! / 0.85 * Math.PI / 0.02));
      prepareGarmentSettle({
        fabric,
        chart: cloth.positions, indices: cloth.indices, flat: patternOf(cloth, worn), stretch: 0.5, held: [], ties: [],
        under: [{ touch: touchOf(skin), gap: 0.001, solid: true }],
      }).settle(positions);
      return positions;
    };
    const height = (p: Float64Array): number => Math.max(...p.filter((_, i) => i % 3 === 2));
    const [loose, tight] = [height(settleTight(1)), height(settleTight(1.3))];
    // The ripple starts 0.001 above the cloth, which was worn at 0.003.
    assert.ok(tight < 0.0041, `${tight}`);
    assert.ok(loose > tight + 0.001, `${loose} ${tight}`);
  });

  it("keeps a held opening where the skin carries it", () => {
    const held: number[] = Array.from({ length: 9 }, (_, i) => i);
    const run = (rows: readonly number[]): number => {
      const positions = cloth.positions.map((value, i) => i % 3 === 1 ? 1.2 * value : value);
      const carried = positions.slice();
      prepareGarmentSettle({
        fabric,
        chart: cloth.positions, indices: cloth.indices, flat: patternOf(cloth), stretch: 0.5, held: rows, ties: [],
        under: [{ touch: touchOf(skin), gap: 0.001, solid: true }],
      }).settle(positions);
      return Math.max(...held.map((i) => Math.abs(positions[3 * i + 1]! - carried[3 * i + 1]!)));
    };
    const kept = run(held), free = run([]);
    assert.ok(kept < 0.5 * free, `${kept} ${free}`);
  });

  it("depends on no pose before it", () => {
    const stretched = cloth.positions.map((value, i) => i % 3 === 0 ? 1.3 * value : value);
    const [first, second] = [stretched.slice(), stretched.slice()];
    settle(first);
    settle(cloth.positions.map((value) => 1.1 * value));
    settle(second);
    assert.deepEqual(second, first);
  });

  it("lies clear of a hump between its points", () => {
    const touch = touchOf(skin);
    const close = grid(8, 0.02, () => 0.0004);
    const { settle: run } = prepareGarmentSettle({
      fabric,
      chart: close.positions, indices: close.indices, flat: patternOf(close), stretch: 0.5, held: [], ties: [], under: [{ touch, gap: 0.001, solid: true }],
    });
    const hump = (x: number, y: number): number => 0.02 * Math.exp(-(x * x + y * y) / 0.001);
    const posed = grid(40, 0.01, hump);
    touch.pose(posed.positions);
    const positions = close.positions.slice();
    run(positions);
    const place = new Float64Array(6);
    let least: number = Infinity;
    for (let i: number = 0; i < close.indices.length; i += 3) {
      const at = [0, 1, 2].map((axis) => [0, 1, 2].reduce((sum, k) => sum + positions[3 * close.indices[i + k]! + axis]! / 3, 0));
      least = Math.min(least, touch.any(at[0]!, at[1]!, at[2]!, 1, place));
    }
    assert.ok(least > 0.0002, `${least}`);
  });

  it("rests on the garment below, and holds what a button ties", () => {
    const lower = grid(10, 0.02, () => 0.002);
    const [body, layer] = [touchOf(skin), touchOf(lower)];
    const last: number = cloth.positions.length / 3 - 1;
    const { settle: run } = prepareGarmentSettle({
      fabric,
      chart: cloth.positions, indices: cloth.indices, flat: patternOf(cloth), stretch: 0.5, held: [], ties: [[0, last]],
      under: [{ touch: body, gap: 0.0005, solid: true }, { touch: layer, gap: 0.0005, solid: false }],
    });
    layer.pose(grid(10, 0.02, () => 0.01).positions);
    const positions = cloth.positions.slice();
    run(positions);
    for (let i: number = 2; i < positions.length; i += 3) if (positions[i]! < 0.0109) assert.fail(`${positions[i]}`);
    const apart = cloth.positions.map((value, i) => i % 3 === 2 ? value : 1.2 * value);
    run(apart);
    const span = (p: Float64Array): number => AutoMovieGeometryMath.hypot(p[0]! - p[3 * last]!, p[1]! - p[3 * last + 1]!);
    assert.ok(span(apart) < 1.01 * span(cloth.positions));
  });

  it("leaves another limb that comes to it", () => {
    // A second sheet of the same body, far away at rest, comes down on the cloth from above.
    const far = grid(4, 0.05, () => 1);
    const count: number = skin.positions.length / 3;
    const pair = {
      positions: Float64Array.from([...skin.positions, ...far.positions]),
      indices: [...skin.indices, ...far.indices.map((_, i) => count + far.indices[i - i % 3 + [0, 2, 1][i % 3]!]!)],
    };
    const touch = touchOf(pair);
    const high = grid(8, 0.02, () => 0.01);
    const { settle: run } = prepareGarmentSettle({
      fabric,
      chart: high.positions, indices: high.indices, flat: patternOf(high), stretch: 0.5, held: [], ties: [], under: [{ touch, gap: 0.001, solid: true }],
    });
    touch.pose(pair.positions.map((value, i) => i >= 3 * count && i % 3 === 2 ? 0.009 : value));
    const positions = high.positions.slice();
    run(positions);
    const middle: number = 3 * (positions.length / 6 - 0.5) + 2;
    assert.ok(positions[middle]! < 0.0085, `${positions[middle]}`);
  });
});
