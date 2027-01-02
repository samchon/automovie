import { AutoMovieGeometryMath, AutoMovieGeometryMeshFollow } from "@automovie/geometry";
import type { IAutoMovieGarmentSolver } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, it } from "vitest";

import { SIDES, finger, tube } from "../test/bentTube";
import { prepareGarmentCarrying } from "./prepareGarmentCarrying";
import { prepareGarmentSettle } from "./prepareGarmentSettle";
import { prepareGarmentTouch } from "./prepareGarmentTouch";
import { readSheetLattice } from "./readSheetLattice";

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
    fabric: {
      id: "knit", thickness: 0.001, density: 0.2, warp: 80, weft: 40,
      shear: 5, bending: 0.002, damping: 0, friction: 0.5,
    },
    ...cloth, under, clearance: 0.001, stretch: 0.5, held: [], ties: [],
    flat: cloth.indices.map((row) => ({ x: cloth.positions[3 * row]!, y: cloth.positions[3 * row + 1]! })),
  };
}

const skin = grid(20, 0.02, 0);
const lower = grid(8, 0.02, 0.003);
const upper = grid(8, 0.02, 0.006);
/** Wider than the cloth over it, whose rim so lies on it as well. */
const wide = grid(10, 0.02, 0.003);

describe("garment carrying", () => {
  it("uses the neutral winner only on the private bearer and still walks a stated face", () => {
    const body = grid(1, 2, 0);
    const sheet = AutoMovieGeometryMeshFollow.prepareSheet(body.indices, 4);
    let walks: number = 0;
    const bearer = prepareGarmentTouch({
      ...sheet,
      get starts(): Uint32Array {
        ++walks;
        return sheet.starts;
      },
    }, body.positions);
    const cloth = grid(1, 0.5, 0.125);
    const bound = wear(cloth);
    // Four particles, five edge middles and two face middles. The two
    // diagonal particles tie and the first triangle owns both.
    for (const mode of ["private", "ordinary", "other", "stated"] as const) {
      const anchors = new Uint32Array(4);
      walks = 0;
      const result = prepareGarmentSettle({
        ...bound, chart: cloth.positions, anchors,
        ...(mode === "ordinary" ? {} : { bearer }),
        choose: (rows) => mode === "stated" && rows.length === 1 && rows[0] === 0 ? 1 : undefined,
        under: [{
          touch: mode === "other" ? { ...bearer } : bearer,
          gap: bound.clearance, solid: true,
        }],
      });
      assert.deepEqual(result.errors, []);
      assert.deepEqual([...anchors], [mode === "stated" ? 1 : 0, 0, 1, 0]);
      assert.equal(walks, mode === "private" ? 0 : mode === "stated" ? 1 : 11, mode);
    }
  });

  it("keeps the neutral owner across a free rim miss and walks the displaced surface", () => {
    const { positions, indices } = grid(1, 2, 0);
    const sheet = AutoMovieGeometryMeshFollow.prepareSheet(indices, 4);
    const touch = prepareGarmentTouch(sheet, positions);
    const place = new Float64Array(8);
    const expected = new Float64Array(8);
    for (const x of [-0.5, 0, 0.5]) {
      const face = touch.own(x, 0, -0.125);
      assert.equal(face, x < 0 ? 1 : 0);
      const room = touch.near(face, x, 0, -0.125, expected);
      assert.equal(room, -0.125);
      assert.deepEqual(touch.initial(x, 0, -0.125, place), [face, room]);
      assert.deepEqual(place, expected);
    }
    // At the same diagonal point the larger half-thickness wins over ordinal.
    const thicker = prepareGarmentTouch(sheet, positions, {
      base: 1 / 64, faces: Float64Array.of(1 / 64, 3 / 64),
    });
    assert.deepEqual(thicker.initial(0, 0, 0.125, place), [1, 0.125]);
    assert.equal(place[6], 1 / 64);
    assert.equal(place[7], 1);
    assert.equal(thicker.near(1, 0, 0, 0.125, expected), 0.125);
    assert.deepEqual(place, expected);
    place.set([1, -0, 3, 4, 5, 6, 7, 8]);
    const prior = place.slice();
    assert.deepEqual(touch.initial(1, 0, 0.125, place), [0, Infinity]);
    assert.deepEqual(place, prior);

    // The point crosses the diagonal in the shifted frame. The neutral
    // seed remains zero while the supporting plane now comes from face one.
    touch.pose(positions.map((value, i) => i % 3 === 0 ? value + 1 : value));
    assert.deepEqual(touch.initial(0.5, 0, 0.125, place), [0, 0.125]);
    assert.equal(place[7], 1);
    assert.equal(touch.near(0, 0.5, 0, 0.125, expected), 0.125);
    assert.deepEqual(place, expected);
    touch.pose(positions);
    assert.deepEqual(touch.initial(0.5, 0, 0.125, place), [0, 0.125]);
    assert.equal(place[7], 0);
  });

  it("replays only normals next to an edited point in face order, including undo", () => {
    for (const side of [8, 16]) {
      const { positions, indices } = grid(side, 0.013, 0);
      const sheet = AutoMovieGeometryMeshFollow.prepareSheet(indices, positions.length / 3);
      const touch = prepareGarmentTouch(sheet, positions);
      const next = positions.slice();
      const centre = (side + 1) * side / 2 + side / 2;
      let reads = 0;
      const watched = new Proxy(next, {
        get(target, key) {
          if (typeof key === "string" && /^\d+$/.test(key)) ++reads;
          return Reflect.get(target, key);
        },
      });
      for (const height of [0.009, -0.004, 0]) {
        next[3 * centre + 2] = height;
        reads = 0;
        touch.pose(watched);
        // One pose scan and at most six incident triangles for each of
        // seven affected rows. A full pass needs 2 * side^2 triangles.
        assert.ok(reads <= next.length + 9 * 7 * 6, String(reads));
        const fresh = prepareGarmentTouch(sheet, next);
        for (const x of [-0.012, 0, 0.012])
          for (const y of [-0.012, 0, 0.012])
            for (const z of [-0.003, 0.003]) {
              const a = new Float64Array(8);
              const b = new Float64Array(8);
              assert.equal(touch.any(x, y, z, Infinity, a), fresh.any(x, y, z, Infinity, b));
              assert.deepEqual(a, b);
            }
        const boxes = touch.surface().boxes;
        reads = 0;
        touch.pose(watched);
        assert.equal(reads, next.length);
        assert.equal(touch.surface().boxes, boxes);
      }
    }
  });

  it("reads the normals of a fresh surface after an edited edge, separate places, the whole sheet and each undo", () => {
    for (const side of [8, 16]) {
      const { positions, indices } = grid(side, 0.013, 0);
      const sheet = AutoMovieGeometryMeshFollow.prepareSheet(indices, positions.length / 3);
      const touch = prepareGarmentTouch(sheet, positions);
      const centre = (side + 1) * side / 2 + side / 2;
      const from = touch.own(0.004, 0.002, 0);
      // One scan of the pose and nine coordinates of each face at an affected row. Two ends of an edge have ten such
      // rows, and two places apart have seven each. No row has more than six faces.
      const least = (rows: number): number => positions.length + 9 * 6 * rows;
      const full = 9 * indices.length / 3;
      for (const [rows, limit] of [
        [[centre, centre + 1], least(10)],
        [[centre - side - 2, centre + side + 2], least(14)],
        [Array.from({ length: positions.length / 3 }, (_, row) => row), 2 * positions.length + full],
      ] as const) {
        const edited = positions.slice();
        for (const [k, row] of rows.entries()) edited[3 * row + 2] = 0.004 + 0.001 * (k % 3);
        for (const next of [edited, positions]) {
          let reads = 0;
          touch.pose(new Proxy(next, {
            get(target, key) {
              if (typeof key === "string" && /^\d+$/.test(key)) ++reads;
              return Reflect.get(target, key);
            },
          }));
          assert.ok(reads <= limit, JSON.stringify({ side, rows: rows.length, reads, limit }));
          // The whole sheet is the control. Its full pass exceeds what an edge may cost.
          if (rows.length > 2) assert.ok(reads > least(10));
          const fresh = prepareGarmentTouch(sheet, next);
          for (const x of [-0.012, 0.004, 0.012])
            for (const y of [-0.012, 0.002, 0.012])
              for (const z of [-0.003, 0.009]) {
                const [a, b] = [new Float64Array(8), new Float64Array(8)];
                assert.equal(touch.any(x, y, z, Infinity, a), fresh.any(x, y, z, Infinity, b));
                assert.deepEqual(a, b);
                assert.equal(touch.near(from, x, y, z, a), fresh.near(from, x, y, z, b));
                assert.deepEqual(a, b);
              }
          const over = [-0.04, -0.04, 0.02, 0.04, -0.04, 0.02, 0, 0.04, 0.02];
          const [a, b] = [new Float64Array(7), new Float64Array(7)];
          const height = touch.rise(from, over, [0, 0, 1], 1, a);
          assert.ok(height > -Infinity);
          assert.equal(height, fresh.rise(from, over, [0, 0, 1], 1, b));
          assert.deepEqual(a, b);
        }
      }
    }
  });

  it("sums the faces at an edited place in declared order, where another order rounds to another normal", () => {
    const [wide, high] = [2 ** 27, 2 ** 26];
    // Faces at the origin whose doubled areas along Z are 2^53, one that is edited, and -2^53. The last one adds 1 along X.
    const big = [[wide, 0, 0], [0, high, 0]];
    const small = [[2, 0, 0], [0, 1, 0]];
    const back = [[-wide, 0, 0], [0, high, 0]];
    const side = [[0, 1, 0], [0, 0, 1]];
    // The triangle stands over the origin across (1, 0, 1).
    const over = [5 / 16, 0, -3 / 16, -1 / 16, 1 / 4, 3 / 16, -1 / 16, -1 / 4, 3 / 16];
    const half = 1 / Math.sqrt(2);
    for (const { fan, expected } of [
      // 2^53 + 1 rounds to 2^53, and the third face takes all of it away.
      { fan: [big, small, back, side], expected: [1, 0, 0] },
      { fan: [big, back, small, side], expected: [half, 0, half] },
    ]) {
      // Separate faces far below keep an edit at the fan cheaper than a full pass.
      const far = Array.from({ length: 24 }, (_, i) => [[4 * i, 0, -99], [4 * i + 1, 0, -99], [4 * i, 1, -99]]).flat();
      const positions = Float64Array.from([[0, 0, 0], ...fan.flat(), ...far].flat());
      const indices = [
        ...fan.flatMap((_, i) => [0, 2 * i + 1, 2 * i + 2]),
        ...far.map((_, i) => 2 * fan.length + 1 + i),
      ];
      const sheet = AutoMovieGeometryMeshFollow.prepareSheet(indices, positions.length / 3);
      const edited = positions.slice();
      edited[3 * (2 * fan.indexOf(small) + 1)] = 1;
      const read = (touch: ReturnType<typeof prepareGarmentTouch>): number[] => {
        const out = new Float64Array(7);
        assert.ok(touch.rise(0, over, [1, 0, 1], 1, out) > -Infinity);
        return [...out.subarray(3, 6)];
      };
      const touch = prepareGarmentTouch(sheet, positions);
      const before = read(touch);
      for (const [axis, value] of [1, 0, 2].entries())
        assert.ok(Math.abs(before[axis]! - value / Math.sqrt(5)) < 1e-15);
      touch.pose(edited);
      assert.deepEqual(read(touch), expected);
      assert.deepEqual(read(prepareGarmentTouch(sheet, edited)), expected);
      touch.pose(positions);
      assert.deepEqual(read(touch), before);
    }
  });

  it("names a triangle that an edit turns over on its pattern when the cloth is bound, and forgets it after the undo", () => {
    const step = 1 / 64;
    const support = grid(8, 2 * step, 0);
    const stretched = support.positions.map((v, i) => i % 3 === 0 ? 1.25 * v : v);
    const cloth = grid(4, step, 1 / 256);
    const carrier = prepareGarmentCarrying(support);
    assert.ok(carrier.success);
    // Only face 6 has particle 4, across from the side between particles 3 and 9.
    const [alone, face] = [4, 6];
    const run = (x: number, y: number) => {
      const sheet = wear(cloth);
      const flat = sheet.flat.map((place, corner) => cloth.indices[corner] === alone ? { x, y } : place);
      const bound = carrier.value.bind({ ...sheet, flat });
      assert.ok(bound.value);
      const settle = bound.value;
      return {
        told: bound.success ? [] : bound.errors.map(({ path, reason }) => [path, reason]),
        pose: () => settle(stretched, []),
      };
    };
    const plain = run(2 * step, -2 * step);
    const expected = plain.pose();
    assert.deepEqual(plain.told, []);
    // The place goes straight over the opposite side: near it, on it, beyond it and out of range.
    assert.deepEqual(run(1.5 * step + 2 ** -40, -1.5 * step).told, []);
    const empty = [["cloth", `Triangles ${face} of sheet "knit" of body 0 have no area without strain. They have no mass and resist nothing.`]];
    const singular = run(1.5 * step, -1.5 * step);
    assert.deepEqual(singular.told, empty);
    const without = singular.pose();
    assert.ok(without.every(Number.isFinite));
    const turned = run(step, -step);
    assert.deepEqual(turned.told, [
      ["cloth", `Triangles ${face} of the cloth lie reversed on its flat pattern, against the rest of their piece.`],
    ]);
    assert.ok(turned.pose().every(Number.isFinite));
    // A triangle that counts for nothing leaves the same pose wherever its corner lies.
    const lost = run(2 ** 600, -(2 ** 600));
    assert.deepEqual(lost.told, empty);
    assert.deepEqual(lost.pose(), without);
    const restored = run(2 * step, -2 * step);
    assert.deepEqual(restored.told, []);
    assert.deepEqual(restored.pose(), expected);
  });

  it("tells every fault of a pattern together in one order", () => {
    const step = 1 / 64;
    const cloth = grid(4, step, 1 / 256);
    const carrier = prepareGarmentCarrying(grid(8, 2 * step, 0));
    assert.ok(carrier.success);
    const sheet = wear(cloth);
    // Particle 20 belongs to face 25 alone and goes onto its opposite side. Particle 4 goes over that of face 6.
    const flat = sheet.flat.map((place, corner) =>
      cloth.indices[corner] === 4 ? { x: step, y: -step }
        : cloth.indices[corner] === 20 ? { x: -1.5 * step, y: 1.5 * step } : place);
    const bound = carrier.value.bind({ ...sheet, flat, thread: new Float64Array(1) });
    assert.ok(!bound.success);
    assert.deepEqual(bound.errors.map(({ path, value }) => [path, value]), [
      ["cloth", [0, 0, 25]], ["cloth", [0, 0, 1]], ["cloth", [6]],
    ]);
  });

  it("takes pieces that are mirrored as a whole and names what turns against its own piece", () => {
    const step = 1 / 64;
    const cloth = grid(4, step, 1 / 256);
    const carrier = prepareGarmentCarrying(grid(8, 2 * step, 0));
    assert.ok(carrier.success);
    const sheet = wear(cloth);
    // Each cell has two faces, and the two cells at the end of each row of four lie at positive X.
    const isRight = (corner: number): boolean => Math.floor(corner / 6) % 4 >= 2;
    const right = Array.from({ length: 32 }, (_, face) => face).filter((face) => isRight(3 * face));
    const cases: readonly { place: (x: number, corner: number) => number; named: readonly number[] }[] = [
      { place: (x) => -x, named: [] },
      // Sewn along X = 0, with the mirrored half laid apart.
      { place: (x, corner) => isRight(corner) ? 1 - x : x, named: [] },
      // Laid back over the other half along the same line, which one piece cannot be.
      { place: (x, corner) => isRight(corner) ? -x : x, named: right },
      // One face alone turns back in a mirrored sheet.
      { place: (x, corner) => cloth.indices[corner] === 4 ? -step : -x, named: [6] },
    ];
    for (const { place, named } of cases) {
      const bound: ReturnType<IAutoMovieGarmentSolver.ICarrier["bind"]> = carrier.value.bind({
        ...sheet,
        flat: sheet.flat.map(({ x, y }, corner) => ({
          x: place(x, corner),
          y: named.length === 1 && cloth.indices[corner] === 4 ? -step : y,
        })),
      });
      assert.deepEqual(bound.success ? [] : bound.errors.map(({ value }) => value), named.length ? [named] : []);
      assert.ok(bound.value);
    }
    // Two panels drawn over each other in axes of their own are no fold once they are named. A face still turns back in one.
    const flat = sheet.flat.map(({ x, y }, corner) => ({ x: isRight(corner) ? -x : x, y }));
    const charts = Array.from({ length: 32 }, (_, face) => isRight(3 * face) ? "back" : "front");
    const read = (cloth: Partial<IAutoMovieGarmentSolver.ICarried>) => {
      const bound = carrier.value.bind({ ...sheet, flat, ...cloth });
      assert.ok(bound.value);
      return bound.success ? [] : bound.errors.map(({ path, value }) => [path, value]);
    };
    assert.deepEqual(read({ charts }), []);
    const back = flat.map((place, corner) => cloth.indices[corner] === 4 ? { x: -step, y: -step } : place);
    assert.deepEqual(read({ charts, flat: back }), [["cloth", [6]]]);
    // Names for another number of faces separate nothing.
    assert.deepEqual(read({ charts: charts.slice(1) }), [["cloth.charts", 31], ["cloth", right]]);
    assert.deepEqual(read({ charts: [], flat: [] }), [["cloth.charts", 0], ["cloth", [0, 0, 0]]]);
    // Two faces that name their corners the other way around, on the cloth and on its pattern, lie where they did.
    const indices = cloth.indices.slice();
    for (const face of [6, 7]) [indices[3 * face + 1], indices[3 * face + 2]] = [indices[3 * face + 2]!, indices[3 * face + 1]!];
    const unoriented = wear({ ...cloth, indices });
    assert.ok(carrier.value.bind(unoriented).success);
    const turned = carrier.value.bind({
      ...unoriented, flat: unoriented.flat.map((place, corner) => indices[corner] === 4 ? { x: step, y: -step } : place),
    });
    assert.deepEqual(turned.success ? [] : turned.errors.map(({ value }) => value), [[6]]);
    // Reversing just the folded face's corner order makes every signed area positive.
    // Its third point still lies on the same side of the edge as its neighbour.
    const reordered = cloth.indices.slice();
    [reordered[19], reordered[20]] = [reordered[20]!, reordered[19]!];
    const folded = wear({ ...cloth, indices: reordered });
    const sameSigns = carrier.value.bind({
      ...folded, flat: folded.flat.map((place, corner) => reordered[corner] === 4 ? { x: step, y: -step } : place),
    });
    assert.deepEqual(sameSigns.success ? [] : sameSigns.errors.map(({ value }) => value), [[6]]);
  });

  it("takes the rest shape for a pattern of a wrong length, in the sheet and in its stretch limit", () => {
    const support = grid(8, 0.04, 0);
    const stretched = support.positions.map((v, i) => i % 3 === 0 ? 1.8 * v : v);
    const sheet = wear(grid(4, 0.02, 0.003));
    const carrier = prepareGarmentCarrying(support);
    assert.ok(carrier.success);
    // The cloth lies flat at rest, so its rest shape is its pattern.
    const stated = carrier.value.bind(sheet);
    assert.ok(stated.success);
    const expected = stated.value(stretched, []);
    for (const flat of [sheet.flat.slice(3), [], [...sheet.flat, { x: 0, y: 0 }]]) {
      const bound = carrier.value.bind({ ...sheet, flat });
      assert.ok(!bound.success && bound.value);
      assert.deepEqual(bound.errors.map(({ path, value }) => [path, value]), [["cloth", [0, 0, 2 * flat.length]]]);
      for (const [i, value] of bound.value(stretched, []).entries())
        assert.ok(Math.abs(value - expected[i]!) <= 1e-6, `${i}: ${value} instead of ${expected[i]}`);
    }
  });

  it("settles a piece beside one whose pattern has no area, and still tells what it did not reach", () => {
    const support = grid(8, 0.04, 0);
    const carrier = prepareGarmentCarrying(support);
    assert.ok(carrier.success);
    const posed = support.positions.map((v, k) => k % 3 === 0 ? 1.5 * v : v);
    const part = grid(4, 0.02, 0.003);
    const alone = wear(part);
    const both = wear({
      positions: Float64Array.of(...part.positions, ...part.positions.map((v, k) => k % 3 ? v : v + 0.1)),
      indices: [...part.indices, ...part.indices.map((point) => point + part.positions.length / 3)],
    });
    const flat = both.flat.map((place, corner) => corner < part.indices.length ? place : { x: 0, y: 0 });
    const read = (cloth: IAutoMovieGarmentSolver.ICarried) => {
      const bound = carrier.value.bind({ ...cloth, tolerance: 1e-24 });
      assert.ok(bound.value);
      const left: number[] = [];
      const pose = bound.value(posed, [], undefined, undefined, (movement) => left.push(movement));
      return { pose, left };
    };
    const expected = read(alone);
    const actual = read({ ...both, flat });
    assert.equal(expected.left.length, 1);
    assert.equal(actual.left.length, 1);
    for (const [i, value] of expected.pose.entries())
      assert.ok(Math.abs(actual.pose[i]! - value) <= 1e-6, `${i}: ${actual.pose[i]} instead of ${value}`);
  });

  it("reports a residual only for a pose that exhausted its requested accuracy", () => {
    const support = grid(8, 0.04, 0);
    const stretched = support.positions.map((v, i) => i % 3 === 0 ? 1.5 * v : v);
    const sheet = wear(grid(4, 0.02, 0.003));
    const carrier = prepareGarmentCarrying(support);
    assert.ok(carrier.success);
    for (const tolerance of [1e-24, 0.02]) {
      const bound = carrier.value.bind({ ...sheet, tolerance });
      assert.ok(bound.success);
      const remaining: number[] = [];
      const tell = (movement: number, limit: number): void => {
        assert.equal(limit, tolerance);
        assert.ok(movement > limit && Number.isFinite(movement));
        remaining.push(movement);
      };
      const places = bound.value(stretched, [], undefined, undefined, tell);
      assert.ok(places.every(Number.isFinite));
      assert.equal(remaining.length, tolerance < 1e-20 ? 1 : 0);
      remaining.length = 0;
      const plain = bound.value(support.positions, [], undefined, undefined, tell);
      assert.ok(plain.every(Number.isFinite));
      assert.deepEqual(plain, sheet.positions);
      assert.equal(remaining.length, 0);
    }
  });

  it("retains usable fallback binding with diagnostics on wrong-length thread and merges errors with null when follow fails", () => {
    const support = grid(8, 0.04, 0);
    const stretched = support.positions.map((v, i) => i % 3 === 0 ? 1.5 * v : v);
    const sheet = wear(grid(4, 0.02, 0.003));
    const carrier = prepareGarmentCarrying(support);
    assert.ok(carrier.success);

    // 1. Wrong-length thread array on a valid carrier & cloth retains usable fallback binding matching omitted thread.
    const omitted = carrier.value.bind(sheet);
    assert.ok(omitted.success);
    const badThread = carrier.value.bind({ ...sheet, thread: new Float64Array(1) });
    assert.equal(badThread.success, false);
    assert.ok(badThread.value !== null, "recoverable sheet thread fault must retain usable fallback binding");
    assert.ok(badThread.errors.length >= 1, "must report wrong-length thread diagnostic");
    assert.ok(badThread.errors.some(({ path }) => path === "cloth"));
    assert.deepEqual(badThread.value(stretched, []), omitted.value(stretched, []));

    // 2. Simultaneous bad skin-follow support (zero-area collapsed patch under cloth) and bad thread:
    //    returns value: null AND merges both follow and sheet errors.
    const zeroAreaSkin = {
      positions: Float64Array.of(
        0, 0, 0, 0.2, 0, 0, 0, 0.2, 0,
        5, 5, 0, 5, 5, 0, 5, 5, 0,
      ),
      indices: [0, 1, 2, 3, 4, 5],
    };
    const brokenCarrier = prepareGarmentCarrying(zeroAreaSkin);
    assert.ok(brokenCarrier.success);
    const offCloth = grid(1, 0.05, 0.003);
    offCloth.positions = offCloth.positions.map((v, i) => i % 3 < 2 ? v + 5 : v);
    const bothFailed = brokenCarrier.value.bind({ ...wear(offCloth), thread: new Float64Array(1) });
    assert.equal(bothFailed.success, false);
    assert.equal(bothFailed.value, null, "no usable skin support must keep value null");
    assert.ok(bothFailed.errors.length >= 2, `expected merged follow+sheet errors, got ${JSON.stringify(bothFailed.errors)}`);
    assert.ok(bothFailed.errors.some(({ path }) => path === "skin.positions"));
    assert.ok(bothFailed.errors.some(({ path }) => path === "cloth"));
  });

  it("keeps distinct poses of repeated lower surfaces", () => {
    const support = grid(2, 0.04, 0);
    const bottom = grid(2, 0.02, 0.002);
    const raised = grid(2, 0.02, 0.01);
    const sheet = grid(1, 0.02, 0.006);
    const carrier = prepareGarmentCarrying(support);
    assert.ok(carrier.success);
    const obstacle = { ...bottom, clearance: 0.001 };
    const separate = carrier.value.bind(wear(sheet, [obstacle, {
      ...obstacle, positions: bottom.positions.slice(), indices: bottom.indices.slice(),
    }]));
    assert.ok(separate.success);
    for (const count of [2, 4]) {
      const same = carrier.value.bind(wear(sheet, Array.from({ length: count }, () => obstacle)));
      assert.ok(same.success);
      for (const last of [false, true]) {
        const layers = Array.from({ length: count }, (_, i) =>
          i === (last ? count - 1 : 0) ? raised.positions : bottom.positions);
        const expected: Float64Array = separate.value(support.positions, [layers[0]!, layers[count - 1]!]);
        assert.ok(expected[2]! >= 0.011);
        assert.deepEqual(same.value(support.positions, layers), expected);
      }
    }
  });

  it("isolates a pose read reentered from an unturned face report", () => {
    const support = grid(1, 0.125, 0);
    const flat = support.positions.map((v, i) => i % 3 === 1 ? 0 : v);
    const base = grid(1, 0.125, 0.003);
    const raised = grid(1, 0.125, 0.01);
    const carrier = prepareGarmentCarrying(support);
    assert.ok(carrier.success);
    const sheet = wear(grid(1, 0.0625, 0.006), [{ ...base, clearance: 0.001 }]);
    const outer = carrier.value.bind(sheet);
    const inner = carrier.value.bind(sheet);
    assert.ok(outer.success && inner.success);
    const order: number[] = [];
    const expected = outer.value(flat, [base.positions], (face) => order.push(face));
    assert.ok(order.length > 0);
    const reports: number[] = [];
    const actual = outer.value(flat, [base.positions], (face) => {
      reports.push(face);
      inner.value(support.positions, [raised.positions]);
    });
    assert.deepEqual(reports, order);
    assert.deepEqual(actual, expected);
  });

  it("measures final clearance over a moving lower layer with mixed hinge anchors", () => {
    const support = grid(4, 1 / 8, 0);
    const hinge = 1 / 16;
    for (let k = 0; k < support.positions.length; k += 3) support.positions[k]! += hinge;
    const bent = support.positions.slice();
    for (let k = 0; k < bent.length; k += 3) {
      if (bent[k]! <= hinge) continue;
      bent[k + 2] = hinge - bent[k]!;
      bent[k] = hinge;
    }
    const patch = grid(1, 1 / 64, 1 / 128);
    for (let k = 0; k < patch.positions.length; k += 3) patch.positions[k]! += hinge / 2;
    const base = grid(2, 1 / 8, 0.003);
    const raised = grid(2, 1 / 8, 0.0075);
    const tolerance = 1e-6;
    function bind() {
      const carrier = prepareGarmentCarrying(support);
      assert.ok(carrier.success);
      const bound = carrier.value.bind({
        ...wear(patch, [{ ...base, clearance: 0.001 }]), held: [0, 3], tolerance,
      });
      assert.ok(bound.success);
      return (up: boolean) => {
        const layer = up ? raised : base;
        const remaining: number[] = [];
        const points = bound.value(up ? bent : support.positions, [layer.positions],
          () => assert.fail("collapsed carrier"), () => assert.fail("crossing"),
          (miss, limit) => {
            assert.equal(limit, tolerance);
            assert.ok(Number.isFinite(miss) && miss > limit);
            remaining.push(miss);
          });
        // A linear face takes its minimum height at a vertex. All faces
        // project inside this horizontal lower layer, held corners included.
        for (let k = 0; k < points.length; k += 3) {
          assert.ok(Math.abs(points[k]!) <= 1 / 8 && Math.abs(points[k + 1]!) <= 1 / 8);
          const shortage = layer.positions[2]! + 0.001 - points[k + 2]!;
          assert.ok(shortage <= (remaining[0] ?? tolerance) + 1e-15);
        }
        if (!up) {
          assert.deepEqual(remaining, []);
          assert.deepEqual(points, patch.positions);
        }
        return { points, remaining };
      };
    }
    const read = bind();
    for (const up of [true, true, false, true]) assert.deepEqual(read(up), bind()(up));
  });

  it("holds the stationary side of a hinge inside a turning lattice cell", () => {
    const support = grid(4, 1 / 8, 0);
    const hinge = 1 / 16;
    for (let i = 0; i < support.positions.length; i += 3) support.positions[i]! += hinge;
    const bent = support.positions.slice();
    for (let i = 0; i < bent.length; i += 3) {
      if (bent[i]! <= hinge) continue;
      bent[i + 2] = hinge - bent[i]!;
      bent[i] = hinge;
    }
    // Every particle is on the stationary panel. Its cell extends to
    // sqrt(2)/8, over the other panel which folds down by a right angle.
    const patch = grid(1, 1 / 64, 1 / 128);
    for (let i = 0; i < patch.positions.length; i += 3) patch.positions[i]! += hinge / 2;
    const follow = AutoMovieGeometryMeshFollow.prepare(support, undefined, undefined, readSheetLattice(support));
    assert.ok(follow.success);
    const lattice = follow.value(patch.positions);
    assert.ok(lattice.success);
    const seed = new Float64Array(patch.positions.length);
    lattice.value(bent, seed);
    assert.ok(seed.some((value, i) => Math.abs(value - patch.positions[i]!) > 1e-3));

    // Two adjustable particles share the stationary panel with two held
    // corners. Check the returned cloth after contact, including replay
    // and undo. No surface reaches the flat patch at its rest height.
    const mixed = () => {
      const carrier = prepareGarmentCarrying(support);
      assert.ok(carrier.success);
      const bound = carrier.value.bind({ ...wear(patch), held: [0, 3], tolerance: 1e-6 });
      assert.ok(bound.success);
      return bound.value;
    };
    const replay = mixed();
    for (const pose of [bent, bent, support.positions, bent]) {
      const result = replay(pose, [], () => assert.fail("collapsed face"),
        () => assert.fail("pierced face"), () => assert.fail("unresolved settlement"));
      assert.deepEqual(result, mixed()(pose, []));
      for (let k = 0; k < result.length; k += 3) {
        const displacement = Math.hypot(result[k]! - patch.positions[k]!,
          result[k + 1]! - patch.positions[k + 1]!, result[k + 2]! - patch.positions[k + 2]!);
        assert.ok(displacement <= 1e-6, JSON.stringify({ k, displacement }));
        assert.ok(result[k]! < hinge && result[k + 2]! >= 0.001);
      }
    }

    const bind = () => {
      const carrier = prepareGarmentCarrying(support);
      assert.ok(carrier.success);
      const bound = carrier.value.bind({ ...wear(patch), held: [3, 0, 2, 1] });
      assert.ok(bound.success);
      return bound.value;
    };
    const read = bind();
    for (const pose of [bent, support.positions, bent]) {
      const reports: number[] = [];
      const result = read(pose, [], (face) => reports.push(face),
        (a, b) => reports.push(a, b), (miss) => reports.push(miss));
      assert.deepEqual(reports, []);
      assert.deepEqual(result, bind()(pose, []));
      for (const [i, value] of result.entries())
        assert.ok(Math.abs(value - patch.positions[i]!) <= 1e-12);
    }
  });

  it("carries the same offset across a folded support when the length unit changes", () => {
    const poses: Float64Array[] = [];
    for (const unit of [1, 1 / 16, 16]) {
      const support = grid(4, unit / 64, 0);
      const sheet = wear(grid(1, unit / 64, unit / 128));
      const carrier = prepareGarmentCarrying(support);
      assert.ok(carrier.success);
      const bound = carrier.value.bind({
        ...sheet, clearance: unit / 1024, held: [0, 1, 2, 3],
        fabric: { ...sheet.fabric, thickness: unit / 1024 },
      });
      assert.ok(bound.success);
      const bent = support.positions.slice();
      for (let i = 0; i < bent.length; i += 3) {
        if (bent[i]! <= 0) continue;
        bent[i + 2] = -0.6 * bent[i]!;
        bent[i]! *= 0.8;
      }
      const pose = bound.value(bent, []).map((x) => x / unit);
      assert.ok(pose[5]! < pose[2]!);
      poses.push(pose);
    }
    for (const pose of poses.slice(1)) assert.deepEqual(pose, poses[0]);
  });

  it("keeps the same contact band when a sheet and its support change scale", () => {
    const heights: number[] = [];
    for (const scale of [1, 16, 1 / 16]) {
      const support = grid(4, 0.04 * scale, 0);
      const sheet = wear(grid(1, 0.02 * scale, 0.006 * scale));
      const surface = grid(2, 0.02 * scale, 0.001 * scale);
      const carrier = prepareGarmentCarrying(support);
      assert.ok(carrier.success);
      const bound = carrier.value.bind({
        ...sheet,
        clearance: scale * sheet.clearance,
        fabric: { ...sheet.fabric, thickness: sheet.fabric.thickness * scale },
        under: [{ ...surface, clearance: 0.001 * scale }],
      });
      assert.ok(bound.success);
      const lifted = grid(2, 0.02 * scale, 0.005 * scale);
      const moved = bound.value(support.positions, [lifted.positions]);
      for (let i = 2; i < moved.length; i += 3) heights.push(moved[i]! / scale);
    }
    for (const height of heights)
      assert.ok(Math.abs(height - 0.007) < 1e-12, JSON.stringify(heights));
  });

  it("keeps the contact band of each panel when two runs share a fabric id", () => {
    const support = grid(6, 0.04, 0);
    const layer = grid(4, 0.04, 0.001);
    const raised = grid(4, 0.04, 0.015);
    const carrier = prepareGarmentCarrying(support);
    assert.ok(carrier.success);
    const square = grid(1, 0.02, 0.016);
    const sheet = wear({
      positions: Float64Array.of(...[-0.03, 0.03].flatMap((shift) =>
        Array.from(square.positions, (v, i) => i % 3 === 0 ? v + shift : v))),
      indices: [...square.indices, ...square.indices.map((point) => point + 4)],
    }, [{ ...layer, clearance: 0.001 }]);
    for (const widths of [[0.002, 0.0005], [0.0005, 0.002]]) {
      const bound = carrier.value.bind({
        ...sheet,
        thickness: { base: sheet.fabric.thickness, faces: widths.flatMap((width) => [width, width]) },
        panels: widths.map((thickness, panel) => ({
          from: 2 * panel, count: 2, fabric: { ...sheet.fabric, thickness },
        })),
      });
      assert.ok(bound.success);
      const pose = bound.value(support.positions, [raised.positions]);
      for (const [panel, thickness] of widths.entries()) {
        const expected = 0.015 + (sheet.fabric.thickness + thickness) / 2 + thickness;
        for (let k = 0; k < 4; ++k)
          assert.ok(Math.abs(pose[12 * panel + 3 * k + 2]! - expected) < 1e-12, JSON.stringify({ pose, expected }));
      }
    }
  });

  it("shares the pull between two held panels by their warp and weft stiffness", () => {
    const carrier = prepareGarmentCarrying(skin);
    assert.ok(carrier.success);
    const posed = skin.positions.map((v, k) => k % 3 === 0 ? 1.05 * v : v);
    const sheet = wear(grid(2, 0.02, 0.01));
    const fabric = { ...sheet.fabric, warp: 400, weft: 100 };
    const observations: number[] = [];
    for (const across of [false, true]) {
      const result = carrier.value.bind({
        ...sheet, fabric, held: [0, 2, 3, 5, 6, 8],
        thread: Float64Array.from(sheet.indices, (_, i) => i % 3 === Number(across) ? 1 : 0),
        panels: [2, 6].map((from) => ({
          from, count: 2, fabric: { ...fabric, warp: 100, weft: 400 },
        })),
      });
      assert.ok(result.success);
      const pose = result.value(posed, []);
      // Two equal spans in series carry the same tension. The softer
      // span takes four fifths of the extra two millimetres.
      for (const p of [1, 4, 7]) observations.push(pose[3 * p]!);
    }
    for (const [i, x] of observations.entries())
      assert.ok(Math.abs(x - (i < 3 ? -0.0006 : 0.0006)) <= 1e-6, JSON.stringify(observations));
  });

  it("counts sewn plies against their own panel thickness when sharing tension", () => {
    const carrier = prepareGarmentCarrying(skin);
    assert.ok(carrier.success);
    const posed = skin.positions.map((v, k) => k % 3 === 0 ? 1.05 * v : v);
    const sheet = wear(grid(2, 0.02, 0.01));
    const fabric = { ...sheet.fabric, thickness: 0.0005 };
    const panel = { ...fabric, thickness: 0.001 };
    const results: number[] = [];
    for (const plies of [1, 3]) {
      const bound = carrier.value.bind({
        ...sheet, fabric, held: [0, 2, 3, 5, 6, 8],
        thread: Float64Array.from(sheet.indices, (_, i) => i % 3 === 0 ? 1 : 0),
        panels: [6, 2].map((from) => ({ from, count: 2, fabric: panel })),
        thickness: {
          base: fabric.thickness,
          stacks: Float64Array.from({ length: 8 }, (_, i) => i % 4 < 2 ? 1 : plies),
          faces: Array.from({ length: 8 }, (_, i) => i % 4 < 2 ? fabric.thickness : plies * panel.thickness),
        },
      });
      assert.ok(bound.success);
      const pose = bound.value(posed, []);
      for (const p of [1, 4, 7]) results.push(pose[3 * p]!);
    }
    // One ply on each side shares the load equally. Three on the right
    // leave the left side taking 1.5 mm of the 2 mm extension.
    for (const [i, x] of results.entries())
      assert.ok(Math.abs(x - (i < 3 ? 0 : 0.0005)) <= 1e-6, JSON.stringify(results));
  });

  it("a compressed piece cannot slow the recovery of a separate stretched piece", () => {
    const carrier = prepareGarmentCarrying(skin);
    assert.ok(carrier.success);
    const posed = skin.positions.map((v, k) => k % 3 ? v : v * (v < 0 ? 1.05 : 0.5));
    const part = grid(2, 0.02, 0.01);
    const left = part.positions.map((v, k) => k % 3 ? v : v - 0.08);
    const right = part.positions.map((v, k) => k % 3 ? v : v + 0.08);
    const results: number[] = [];
    for (const together of [false, true]) {
      const bound = carrier.value.bind(wear({
        positions: together ? Float64Array.of(...left, ...right) : left,
        indices: together ? [...part.indices, ...part.indices.map((i) => i + 9)] : part.indices,
      }));
      assert.ok(bound.success);
      const pose = bound.value(posed, []);
      results.push(pose[6]! - pose[0]!);
    }
    for (const width of results) assert.ok(Math.abs(width - 0.04) <= 1e-6, JSON.stringify(results));
  });

  it("each read selects its own skin pose across interleaved bindings", (): void => {
    const rest = grid(2, 0.04, 0);
    const lifted = grid(2, 0.04, 0.01);
    const carrier = prepareGarmentCarrying(rest);
    assert.ok(carrier.success);
    const first = carrier.value.bind(wear(grid(1, 0.02, 0.003)));
    const second = carrier.value.bind(wear(grid(1, 0.02, 0.005)));
    assert.ok(first.success && second.success);
    const raised = first.value(lifted.positions, []);
    const neutral = second.value(rest.positions, []);
    for (let i = 2; i < raised.length; i += 3) {
      assert.ok(Math.abs(raised[i]! - 0.013) < 1e-6);
      assert.ok(Math.abs(neutral[i]! - 0.005) < 1e-6);
    }
    assert.deepEqual(first.value(lifted.positions, []), raised);
  });

  it("binds a shared edge to the same face across a hierarchy split and a nearer disconnected sheet", () => {
    for (const d of [1 / 512, 1 / 128]) for (const sign of [-1, 1]) {
      // Both faces project the lattice origin onto the middle of their
      // common edge. Only the second face turns when the sheet folds.
      const z = sign * d;
      const positions = Float64Array.of(-d, 0, z, d, 0, z, 0, d, z, 0, -d, z);
      const indices = [0, 1, 2, 1, 0, 3];
      const sheet = AutoMovieGeometryMeshFollow.prepareSheet(indices, 4);
      const leaf = (face: number) => {
        const entry = AutoMovieGeometryMeshFollow.box.face(indices, positions, face);
        return { type: "leaf" as const, low: entry.low, high: entry.high, triangles: [entry] };
      };
      const root = {
        type: "branch" as const, low: [-d, -d, z], high: [d, d, z],
        left: leaf(1), right: leaf(0),
      };
      const point = [0, 0, 0] as const;
      const square = d * d;
      assert.equal(AutoMovieGeometryMeshFollow.find(root, indices, positions, point, square), null);
      const winner = AutoMovieGeometryMeshFollow.find(root, indices, positions, point);
      assert.equal(winner?.face, 0);
      assert.equal(winner?.distance, square);
      const touch = prepareGarmentTouch(sheet, positions);
      const place = new Float64Array(8);
      for (const from of [1, 0]) {
        assert.equal(Math.abs(touch.near(from, ...point, place)), d);
        assert.equal(place[7], 0);
      }

      const other = Float64Array.of(...positions, -d, -d, z / 2, d, -d, z / 2, 0, d, z / 2);
      const together = { positions: other, indices: [...indices, 4, 5, 6] };
      for (const [skin, follow] of [
        [positions, AutoMovieGeometryMeshFollow.prepare({ positions, indices }, sheet, root, readSheetLattice({ positions, indices }))],
        [other, AutoMovieGeometryMeshFollow.prepare(together, undefined, undefined, readSheetLattice(together))],
      ] as const) {
        assert.ok(follow.success);
        const folded = skin.slice();
        folded[10] = 0;
        folded[11] = 2 * z;
        for (const anchor of [1, 0]) {
          const move = follow.value(point, Uint32Array.of(anchor));
          assert.ok(move.success);
          const out = new Float64Array(3);
          move.value(folded, out);
          assert.deepEqual([...out], [0, 0, 0]);
        }
      }
    }
  });

  it("keeps the shared diagonal of an open sheet distinct from its free edges", (): void => {
    const failures: number[][] = [];
    for (const step of [0.125, 2])
      for (const diagonal of [[0, 1, 3, 0, 3, 2], [0, 1, 2, 1, 3, 2]])
        for (const orientation of [1, -1]) {
          const indices = orientation === 1 ? diagonal : diagonal.slice().reverse();
          const { positions } = grid(1, step, 0);
          const touch = prepareGarmentTouch(AutoMovieGeometryMeshFollow.prepareSheet([3, 3, 0, ...indices], 4), positions);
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
      const first = bound.value(skin.positions, [beneath.positions]);
      const raised = grid(1, 0.25, 0.01);
      const moved = bound.value(skin.positions, [raised.positions]);
      assert.deepEqual(bound.value(skin.positions, [beneath.positions]), first);
      assert.deepEqual(bound.value(skin.positions, [raised.positions]), moved);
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
        const neutral = bound.value(skin.positions, [support.positions]);
        const moved = bound.value(skin.positions, [posed.positions]);
        assert.deepEqual(bound.value(skin.positions, [support.positions]), neutral);
        assert.deepEqual(bound.value(skin.positions, [posed.positions]), moved);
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
      const expected = turn(lower.positions);
      for (const [i, value] of bound.value(turn(skin.positions), []).entries()) assert.ok(Math.abs(value - expected[i]!) < 1e-6);
    }
  });

  it("rests on the pose of the cloth beneath it", () => {
    const carrier = prepareGarmentCarrying(skin);
    assert.ok(carrier.success);
    const bound = carrier.value.bind(wear(upper, [{ ...wide, clearance: 0.001 }]));
    assert.ok(bound.success);
    // The cloth beneath rises above the place to which the skin carries this one.
    const raised = wide.positions.map((value, i) => i % 3 === 2 ? 0.01 : value);
    const places = bound.value(skin.positions, [raised]);
    for (let i: number = 2; i < places.length; i += 3) assert.ok(places[i]! > 0.0109, `${places[i]}`);
  });

  it("prepares a frozen lower layer once for two outer layers with different clearances", (): void => {
    const skin = grid(2, 0.125, 0);
    const carrier = prepareGarmentCarrying(skin);
    assert.ok(carrier.success);
    const base = grid(1, 0.125, 0.003);
    let reads = 0;
    const counted = (rows: number[]) => new Proxy(rows, {
      get(target, key, receiver) {
        if (key === "0") ++reads;
        return Reflect.get(target, key, receiver);
      },
    });
    const bottom = { positions: base.positions, indices: counted(base.indices), clearance: 0.001 };
    const middle = grid(1, 0.0625, 0.006);
    const top = grid(1, 0.03125, 0.009);
    const inner = carrier.value.bind(wear(middle, [bottom]));
    assert.ok(inner.success);
    assert.equal(reads, 1);
    const outer = carrier.value.bind(wear(top, [
      { ...bottom, clearance: 0.002 }, { ...middle, clearance: 0.001 },
    ]));
    assert.ok(outer.success);
    assert.equal(reads, 1);
    const up = grid(1, 0.125, 0.01).positions;
    const raised = inner.value(skin.positions, [up]);
    const over = outer.value(skin.positions, [up, raised]);
    for (let i = 2; i < over.length; i += 3) {
      assert.ok(raised[i]! >= 0.011 - 1e-6);
      assert.ok(over[i]! >= raised[i]! + 0.001 - 1e-6);
    }
    const neutral = inner.value(skin.positions, [base.positions]);
    assert.deepEqual(outer.value(skin.positions, [up, raised]), over);
    assert.deepEqual(inner.value(skin.positions, [base.positions]), neutral);
    assert.equal(reads, 1);
    const higher = grid(1, 0.125, 0.004).positions;
    const changed = carrier.value.bind(wear(top, [{ ...bottom, positions: higher }]));
    assert.ok(changed.success);
    assert.equal(reads, 2);
    const other = carrier.value.bind(wear(middle, [{ ...bottom, indices: counted([0, 1, 2, 1, 3, 2]) }]));
    assert.ok(other.success);
    assert.equal(reads, 3);
    for (const result of [changed.value(skin.positions, [up]), other.value(skin.positions, [up])])
      for (let i = 2; i < result.length; i += 3) assert.ok(result[i]! >= 0.011 - 1e-6);
    const next = prepareGarmentCarrying(grid(2, 0.125, 0));
    assert.ok(next.success);
    assert.ok(next.value.bind(wear(middle, [bottom])).success);
    assert.equal(reads, 4);
  });

  it("prepares no lower surfaces for failed bindings and recovers on the same carrier", (): void => {
    const patch = grid(2, 0.125, 0);
    // The separate face one metre away has three rows but no area.
    const body = {
      positions: Float64Array.of(...patch.positions, 1, -0.125, 0, 1, 0, 0, 1, 0.125, 0),
      indices: [...patch.indices, 9, 10, 11],
    };
    const top = grid(1, 0.03125, 0.009);
    const off = { ...top, positions: top.positions.map((v, i) => i % 3 === 0 ? v + 1 : v) };
    for (const [layers, retries] of [[1, 32], [2, 64]] as const) {
      const carrier = prepareGarmentCarrying(body);
      const fresh = prepareGarmentCarrying(body);
      assert.ok(carrier.success && fresh.success);
      const inner = carrier.value.bind(wear(grid(1, 0.125, 0.002)));
      assert.ok(inner.success);
      const before = inner.value(body.positions, []);
      let reads = 0;
      const collect = () => Array.from({ length: layers }, (_, layer) => {
        const surface = grid(1, 0.125, 0.002 * (layer + 1));
        return {
          positions: surface.positions,
          get indices(): number[] {
            ++reads;
            return surface.indices;
          },
          clearance: 0.001,
        };
      });
      for (let i = 0; i < retries; ++i) {
        const failed: ReturnType<IAutoMovieGarmentSolver.ICarrier["bind"]> =
          carrier.value.bind(wear(off, collect()));
        assert.ok(!failed.success);
        assert.equal(failed.value, null);
        assert.deepEqual(failed.errors.map(({ path, value, reason }) => [path, value, reason]),
          [["skin.positions", 9, "The skin below the cloth has no area."]]);
      }
      assert.equal(reads, 0);
      assert.deepEqual(inner.value(body.positions, []), before);
      const under = collect();
      const bound = carrier.value.bind(wear(top, under));
      assert.ok(bound.success);
      assert.equal(reads, layers);
      const expected = fresh.value.bind(wear(top, collect()));
      assert.ok(expected.success);
      const neutral = under.map((layer) => layer.positions);
      const raised = neutral.map((points) => points.map((v, i) => i % 3 === 2 ? v + 0.01 : v));
      for (const pose of [neutral, raised, neutral]) {
        const result = bound.value(body.positions, pose);
        assert.deepEqual(result, expected.value(body.positions, pose));
        for (let i = 2; i < result.length; i += 3)
          assert.ok(result[i]! >= pose[layers - 1]![i]! + 0.001 - 1e-6);
      }
      assert.equal(reads, 2 * layers);
    }
  });

  it("keeps each layer's pose and original face reports in either binding order", (): void => {
    const rest = grid(1, 0.125, 0);
    // Drop a repeated triangle between the two faces. A collapsed pose
    // must still name the original faces in the order their corners bind.
    const indices = [0, 1, 3, 0, 0, 0, 0, 3, 2];
    const flat = rest.positions.map((v, i) => i % 3 === 1 ? 0 : v);
    const base = grid(1, 0.125, 0.003);
    const raised = grid(1, 0.125, 0.01);
    const cloth = grid(1, 0.0625, 0.006);
    for (let i = 0; i < cloth.positions.length; i += 3) cloth.positions[i]! /= 2;
    // The plane rises to 10 mm. Both clearances plus the extra millimetre
    // for curvature fit in the 3 mm between the neutral layers.
    const thin = { clearance: 0.001, height: 0.012 };
    const thick = { clearance: 0.002, height: 0.013 };
    const run = (order: readonly (typeof thin)[]) => {
      const carrier = prepareGarmentCarrying({ positions: rest.positions, indices });
      assert.ok(carrier.success);
      const layers = order.map(({ clearance, height }) => {
        const bound = carrier.value.bind(wear(cloth, [{ ...base, clearance }]));
        assert.ok(bound.success);
        return (collapsed: boolean) => {
          const reports: number[][] = [];
          const points = bound.value(collapsed ? flat : rest.positions, [(collapsed ? base : raised).positions],
            (face) => reports.push([face]), (face, other) => reports.push([face, other]));
          assert.deepEqual(reports, collapsed ? [[0], [2]] : []);
          assert.ok(points.every(Number.isFinite));
          if (!collapsed)
            for (let i = 2; i < points.length; i += 3) {
              assert.ok(points[i]! >= raised.positions[i]! + clearance);
              assert.ok(Math.abs(points[i]! - height) < 1e-6, String(points[i]));
            }
          return points;
        };
      });
      const first = layers.map((read) => read(true));
      const lifted = layers.map((read) => read(false));
      for (let i = layers.length - 1; i >= 0; --i) {
        assert.deepEqual(layers[i]!(true), first[i]);
        assert.deepEqual(layers[i]!(false), lifted[i]);
      }
      return order.map((_, i) => [first[i], lifted[i]]);
    };
    assert.deepEqual(run([thin, thick]), run([thick, thin]).reverse());
    // With 2.5 mm of clearance only half a millimetre remains for curvature.
    const capped = { clearance: 0.0025, height: 0.013 };
    assert.deepEqual(run([thin, capped]), run([capped, thin]).reverse());
  });

  it("binds on the neutral skin even after reading a raised pose", (): void => {
    const skin = grid(2, 0.04, 0);
    const cloth = grid(1, 0.02, 0.003);
    const carrier = prepareGarmentCarrying(skin);
    assert.ok(carrier.success);
    const before = carrier.value.bind(wear(cloth));
    assert.ok(before.success);
    const lifted = grid(2, 0.04, 0.01).positions;
    const first = before.value(lifted, []);
    const after = carrier.value.bind(wear(cloth));
    assert.ok(after.success);
    const raised = after.value(lifted, []);
    assert.deepEqual(raised, first);
    for (let i = 2; i < raised.length; i += 3) assert.ok(Math.abs(raised[i]! - 0.013) < 1e-6);
    assert.deepEqual(after.value(skin.positions, []), before.value(skin.positions, []));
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
      const pose: Float64Array = bound.value(skin.positions, [raised]);
      const restored: Float64Array = bound.value(skin.positions, [base]);
      assert.deepEqual(bound.value(skin.positions, [far]), restored);
      assert.deepEqual(bound.value(skin.positions, [raised]), pose);
      assert.deepEqual(bound.value(skin.positions, [base]), restored);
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
    const original = bound.value(skin.positions, [from.positions]);
    const moved = bound.value(skin.positions, [raised]);
    assert.deepEqual(bound.value(skin.positions, [from.positions]), original);
    assert.deepEqual(bound.value(skin.positions, [raised]), moved);
    for (let i: number = 2; i < moved.length; i += 3) {
      assert.ok(Math.abs(original[i]! - 0.006) < 1e-6);
      assert.ok(moved[i]! - raised[2]! >= 0.001 - 1e-6, String([i, moved[i], raised[2]]));
    }
  });

  it("locates both sides of the narrow space between two closed fingers", (): void => {
    const { positions, indices } = finger(false);
    const count = positions.length / 3;
    const sheet = AutoMovieGeometryMeshFollow.prepareSheet([...indices, ...indices.map((v) => v + count)], 2 * count);
    assert.ok(sheet.rim.every((open) => open === 0));
    const at = new Float64Array(8);
    for (const [apart, gap] of [[0.019, 0.0005], [0.021, 0.0015]] as const) {
      const together = new Float64Array(2 * positions.length);
      together.set(positions);
      together.set(positions.map((v, k) => k % 3 === 2 ? v + apart : v), positions.length);
      const touch = prepareGarmentTouch(sheet, together);
      // At 19 mm the two skins leave 2 mm. A sleeve 1.5 mm off the first already needs to move.
      const nearest = touch.own(0.025, 0, 0.01);
      assert.equal(nearest < indices.length / 3, apart === 0.021);
      assert.ok(Math.abs(touch.any(0.025, 0, 0.01, 0.01, at) - gap) < 1e-12);

      // At 19 mm the neighbouring finger is also nearer at two face
      // centres, but there it is more than the 1 mm clearance away.
      const sleeve = tube(0.01, 10, 11, false);
      const anchors = new Uint32Array(sleeve.positions.length / 3);
      const supports: number[] = [];
      let probes = 0;
      const bound = wear(sleeve);
      prepareGarmentSettle({
        ...bound, chart: sleeve.positions, anchors, flat: sleeve.flat,
        under: [{
          gap: bound.clearance, solid: true,
          touch: {
            ...touch,
            own(x, y, z) {
              ++probes;
              return touch.own(x, y, z);
            },
            rise(from, ...args) {
              supports.push(from);
              return touch.rise(from, ...args);
            },
          },
        }],
      });
      // Two rings, four edges and two faces per side. Only the two
      // nearest vertices, their common edge and two faces need a second query.
      assert.equal(probes, 8 * SIDES + (apart === 0.019 ? 5 : 0));
      assert.equal(supports.length, sleeve.indices.length / 3);
      for (const face of [...anchors, ...supports]) assert.ok(face >= 0 && face < indices.length / 3, String(face));
    }
  });

  it("binds a tilted cloth at its own vertex after probing across a slit", () => {
    const wall = grid(2, 0.04, -0.001);
    const count = wall.positions.length / 3;
    const indices = [...wall.indices, ...wall.indices.map((v) => v + count).reverse()];
    const touch = prepareGarmentTouch(
      AutoMovieGeometryMeshFollow.prepareSheet(indices, 2 * count),
      Float64Array.of(...wall.positions, ...grid(2, 0.04, 0.001).positions),
    );
    for (const sign of [1, -1]) {
      const z = sign * 0.0005;
      // The first point projects to the common vertex of six faces. The
      // tilted normal probes the interior of a different triangle beyond it.
      const chart = Float64Array.of(0, 0, z, 0.000125, 0, z + 0.0000625, 0, 0.000125, z + 0.00003125);
      const cloth = { positions: chart, indices: sign > 0 ? [0, 1, 2] : [0, 2, 1] };
      const anchors = new Uint32Array(3);
      prepareGarmentSettle({
        ...wear(cloth), chart, anchors,
        under: [{ touch, gap: 0.001, solid: true }],
      });
      // In either winding the first face of the carrying wall owns the tie.
      assert.equal(anchors[0], sign > 0 ? 0 : wall.indices.length / 3);
    }
  });

  it("does not accelerate a particle against the extension past a free edge", () => {
    const floor = grid(2, 0.04, 0);
    const count = floor.positions.length / 3;
    const cloth = { positions: grid(1, 0.002, 0.001).positions.slice(0, 9), indices: [0, 1, 2] };
    for (const sign of [1, -1]) {
      const flap = grid(2, 0.0018, 0.007);
      for (let i = 0; i < flap.positions.length; i += 3) {
        flap.positions[i + 2]! -= sign * flap.positions[i]! / 2;
        flap.positions[i]! -= sign * 0.009;
      }
      const sheet = AutoMovieGeometryMeshFollow.prepareSheet([
        ...floor.indices, ...flap.indices.map((v) => v + count).reverse(),
      ], 2 * count);
      const touch = prepareGarmentTouch(sheet, Float64Array.of(...floor.positions, ...flap.positions));
      const { settle } = prepareGarmentSettle({
        ...wear(cloth), chart: cloth.positions,
        under: [{ touch, gap: 0.001, solid: true }],
      });
      const points = grid(1, 0.002, 0.0055).positions.slice(0, 9);
      const at = sign > 0 ? 0 : 3;
      points[at] = -sign * 0.009;
      // Initially 1.5 / sqrt(1.25) mm below the flap. Restoring the
      // 2 mm edge brings the particle past its rim, where the extended
      // plane cuts the cloth but no material touches it.
      const place = new Float64Array(8);
      const gap = touch.any(points[at]!, points[at + 1]!, points[at + 2]!, 0.01, place);
      assert.ok(gap > 0.001 && gap < 0.002);
      settle(points);
      assert.ok(sign * points[at]! > -0.0072);
      for (let i = 2; i < points.length; i += 3) assert.equal(points[i], 0.0055);
    }
  });

  it("keeps a third wall active after the opposite wall of a slit moves away", () => {
    const wall = grid(2, 0.04, 0);
    const count = wall.positions.length / 3;
    const indices = [
      ...wall.indices,
      ...wall.indices.map((i) => i + count).reverse(),
      ...wall.indices.map((i) => i + 2 * count).reverse(),
    ];
    const sheet = AutoMovieGeometryMeshFollow.prepareSheet(indices, 3 * count);
    const walls = (stop: number, third: number) => Float64Array.of(
      ...grid(2, 0.04, -0.001).positions,
      ...grid(2, 0.04, stop).positions,
      ...grid(2, 0.04, third).positions,
    );
    const touch = prepareGarmentTouch(sheet, walls(0.001, 0.012));
    const cloth = grid(1, 0.02, 0.0005);
    const { settle } = prepareGarmentSettle({
      ...wear(cloth), chart: cloth.positions,
      under: [{ touch, gap: 0.001, solid: true }],
    });
    // The new obstacle, unlike the original stop, was not worn closer
    // than the clearance. It must leave the full millimetre.
    for (const height of [0.004, 0.012, 0.004]) {
      touch.pose(walls(0.014, height));
      const points = grid(1, 0.02, 0.0045).positions;
      settle(points);
      for (let i = 2; i < points.length; i += 3)
        assert.ok(Math.abs(points[i]! - Math.min(0.0045, height - 0.001)) < 1e-12);
    }
  });

  it.each([false, true])("reports the final slit shortage after the last push, held %s", (held) => {
    const wall = grid(2, 0.04, -0.001);
    const count = wall.positions.length / 3;
    const sheet = AutoMovieGeometryMeshFollow.prepareSheet([
      ...wall.indices, ...wall.indices.map((i) => i + count).reverse(),
    ], 2 * count);
    const walls = (top: number) => Float64Array.of(...wall.positions, ...grid(2, 0.04, top).positions);
    const cloth = grid(1, 0.02, 0.0005);
    function bind() {
      const touch = prepareGarmentTouch(sheet, walls(0.001));
      const { settle, tolerance } = prepareGarmentSettle({
        ...wear(cloth), chart: cloth.positions, held: held ? [0, 1, 2, 3] : [],
        under: [{ touch, gap: 0.001, solid: true }],
      });
      return (top: number) => {
        touch.pose(walls(top));
        const points = cloth.positions.slice();
        const residual = settle(points);
        // The two neutral planes require 1.5 mm and 0.5 mm respectively.
        // Whichever was pushed last, measure both on the returned positions.
        let shortage = 0;
        for (let k = 2; k < points.length; k += 3)
          shortage = Math.max(shortage, 0.0005 - points[k]!, points[k]! + 0.0005 - top);
        assert.ok(residual >= shortage - 1e-15);
        if (top < 0.001) {
          assert.ok(shortage >= (0.001 - top) / 2 - 1e-15);
          assert.ok(residual > tolerance);
        } else {
          assert.ok(shortage <= tolerance);
          assert.ok(residual <= tolerance);
        }
        return { points, residual };
      };
    }
    const read = bind();
    for (const top of [0.001, 0.00075, 0.00075, 0.001])
      assert.deepEqual(read(top), bind()(top));
  });

  it("projects both stops of a moving slit onto the settled cloth in either orientation", () => {
    const wall = grid(2, 0.04, 0);
    const count = wall.positions.length / 3;
    const indices = [...wall.indices, ...wall.indices.map((v) => v + count).reverse()];
    const sheet = AutoMovieGeometryMeshFollow.prepareSheet(indices, 2 * count);
    const walls = (z: number) => Float64Array.of(
      ...grid(2, 0.04, z - 0.001).positions, ...grid(2, 0.04, z + 0.001).positions,
    );
    for (const sign of [-1, 1]) {
      const cloth = grid(1, 0.02, sign * 0.0005);
      if (sign < 0) cloth.indices.reverse();
      const touch = prepareGarmentTouch(sheet, walls(0));
      const { settle } = prepareGarmentSettle({
        ...wear(cloth), chart: cloth.positions,
        under: [{ touch, gap: 0.001, solid: true }],
      });
      // The two walls leave exactly the original room, 1.5 mm against
      // the carrier and 0.5 mm against the stop. Approach from both sides.
      for (const shift of [0.003, -0.003, 0.003]) {
        touch.pose(walls(shift));
        for (const offset of [-0.03, -0.00025, 0.00025, 0.03]) {
          const points = cloth.positions.map((v, i) => i % 3 === 2 ? v + shift + offset : v);
          settle(points);
          for (let i = 2; i < points.length; i += 3)
            assert.ok(Math.abs(points[i]! - shift - sign * 0.0005) < 1e-12);
        }
      }
    }
  });

  it("carries on the inside of a slit whichever side of the cloth faces out", (): void => {
    const wall = grid(2, 0.04, 0);
    const count = wall.positions.length / 3;
    const indices = [...wall.indices, ...wall.indices.map((v) => v + count).reverse()];
    const pose = (low: number, high: number) =>
      Float64Array.of(...grid(2, 0.04, low).positions, ...grid(2, 0.04, high).positions);
    // The nearer wall lies outside the cloth, 0.5 or 1.25 mm away.
    for (const [sign, outside] of [[1, 0.001], [-1, 0.001], [1, 0.00175], [-1, 0.00175]] as const) {
      const moved = (distance: number) => sign > 0 ? pose(-distance, outside) : pose(-outside, distance);
      const carrier = prepareGarmentCarrying({ positions: moved(0.001), indices });
      assert.ok(carrier.success);
      const cloth = grid(1, 0.02, sign * 0.0005);
      if (sign < 0) cloth.indices.reverse();
      const bound = carrier.value.bind(wear(cloth));
      assert.ok(bound.success);
      for (const distance of [0.011, 0.001, 0.006, 0.011]) {
        const points = bound.value(moved(distance), []);
        for (let i = 2; i < points.length; i += 3)
          assert.ok(Math.abs(points[i]! - sign * (0.0015 - distance)) < 1e-6);
      }
    }
  });

  it("carries a loose piece by the part that it names, and keeps it clear of nearer skin", () => {
    // The cloth hangs 12 mm over its own part and 8 mm below another one, beyond the reach of any contact. It is wider
    // than its own part.
    const [part, other, cloth] = [grid(2, 0.02, 0), grid(2, 0.04, 0.02), wear(grid(4, 0.015, 0.012))];
    const count = part.positions.length / 3;
    const indices = [...part.indices, ...other.indices.map((v) => v + count).reverse()];
    const faces = part.indices.map((_, i) => i).slice(0, part.indices.length / 3);
    const particles = Array.from({ length: cloth.positions.length / 3 }, (_, i) => i);
    const pose = (along: number, height: number, ceiling: number) => Float64Array.of(
      ...part.positions.map((v, k) => k % 3 === 0 ? v + along : k % 3 === 2 ? v + height : v),
      ...other.positions.map((v, k) => k % 3 === 2 ? ceiling : v),
    );
    // A skin with a thickness for each face, here all alike, carries as one without.
    for (const thickness of [undefined, { base: 0.001, faces: new Array<number>(indices.length / 3).fill(0.001) }]) {
      const carrier = prepareGarmentCarrying({ positions: pose(0, 0, 0.02), indices, thickness });
      assert.ok(carrier.success);
      const run = (carriers: IAutoMovieGarmentSolver.ICarried["carriers"], ...posed: Parameters<typeof pose>) => {
        const bound = carrier.value.bind({ ...cloth, carriers });
        assert.ok(bound.success);
        return bound.value(pose(...posed), []);
      };
      const near = (points: Float64Array, along: number, height: number) => {
        for (const [k, value] of points.entries())
          assert.ok(Math.abs(value - cloth.positions[k]! - [along, 0, height][k % 3]!) < 1e-6, `${k}: ${value}`);
      };
      near(run([{ particles, faces }], 0.01, 0.003, 0.02), 0.01, 0.003);
      for (const carriers of [undefined, []]) near(run(carriers, 0.01, 0.003, 0.02), 0, 0);
      // Both parts are named, so the nearer one carries again.
      near(run([{ particles, faces }, { particles, faces: faces.map((face) => face + faces.length) }], 0.01, 0.003, 0.02), 0, 0);
      // The other part comes down to 10 mm and pushes the cloth to a millimetre below it, also beside its own part.
      near(run([{ particles, faces }], 0, 0, 0.01), 0, -0.003);
    }
  });

  it("carries on the wall that a slit names or shows, whatever the skin's thickness, and keeps the distance to the other", () => {
    const wall = grid(2, 0.04, 0);
    const count = wall.positions.length / 3;
    const indices = [...wall.indices, ...wall.indices.map((v) => v + count).reverse()];
    const half = wall.indices.length / 3;
    const pose = (low: number, high: number) =>
      Float64Array.of(...grid(2, 0.04, low).positions, ...grid(2, 0.04, high).positions);
    const cloth = wear(grid(1, 0.02, 0.0005));
    const particles = [0, 1, 2, 3];
    const lower = Array.from({ length: half }, (_, face) => face);
    for (const thickness of [undefined, { base: 0.0001, faces: new Array<number>(2 * half).fill(0.0001) }]) {
      const carrier = prepareGarmentCarrying({ positions: pose(-0.001, 0.001), indices, thickness });
      assert.ok(carrier.success);
      for (const [carriers, low, high, height] of [
        // The side of the cloth tells the lower wall, and so does its name.
        [undefined, -0.006, 0.001, -0.0045],
        [[{ particles, faces: lower }], -0.006, 0.001, -0.0045],
        // The upper wall is nearer. Once it is named, the cloth stays below it.
        [[{ particles, faces: lower.map((face) => face + half) }], -0.006, 0.001, 0.0005],
        // Only half a millimetre was left to the upper wall. That still suffices where both walls have come down.
        [[{ particles, faces: lower }], -0.006, -0.004, -0.0045],
      ] as const) {
        const bound = carrier.value.bind({ ...cloth, carriers });
        assert.ok(bound.success);
        const points = bound.value(pose(low, high), []);
        for (let i = 2; i < points.length; i += 3)
          assert.ok(Math.abs(points[i]! - height) < 1e-6, `${points[i]} instead of ${height}`);
      }
    }
  });

  it("carries by the skin and not by its thickness, which moves only what the cloth touches", () => {
    const [low, high] = [grid(2, 0.04, 0), grid(2, 0.04, 0.02)];
    const count = low.positions.length / 3;
    const half = low.indices.length / 3;
    const cloth = wear(grid(1, 0.02, 0.009));
    const pose = (height: number) =>
      Float64Array.of(...grid(2, 0.04, height).positions, ...high.positions);
    const carrier = prepareGarmentCarrying({
      positions: pose(0), indices: [...low.indices, ...high.indices.map((v) => v + count).reverse()],
      // The upper skin lies 11 mm away and reaches 5 mm farther out, so its surface is nearer than the lower one.
      thickness: { base: 0.001, faces: Array.from({ length: 2 * half }, (_, face) => face < half ? 0.001 : 0.011) },
    });
    assert.ok(carrier.success);
    const bound = carrier.value.bind(cloth);
    assert.ok(bound.success);
    for (const height of [0.003, 0, 0.003]) {
      const points = bound.value(pose(height), []);
      for (let i = 2; i < points.length; i += 3)
        assert.ok(Math.abs(points[i]! - 0.009 - height) < 1e-6, `${points[i]} over ${height}`);
    }
  });

  it("tells every group that names nothing usable, and binds only if no particle is left without a face", () => {
    const support = grid(2, 0.04, 0);
    // The last triangle has no area, and the one before it names a corner twice.
    const indices = [...support.indices, 0, 0, 1, 0, 1, 2];
    const carrier = prepareGarmentCarrying({ positions: support.positions, indices });
    assert.ok(carrier.success);
    const cloth = wear(grid(1, 0.02, 0.003));
    const read = (carriers: NonNullable<IAutoMovieGarmentSolver.ICarried["carriers"]>, more = {}) => {
      const bound = carrier.value.bind({ ...cloth, carriers, ...more });
      return { usable: bound.value !== null, told: bound.success ? [] : bound.errors.map(({ path, value }) => [path, value]) };
    };
    assert.deepEqual(read([{ particles: [0, 0, 1], faces: [0, 7, 7] }]), { usable: true, told: [] });
    assert.deepEqual(read([{ particles: [0, 4, -1], faces: [0, 10, 0.5] }]), {
      usable: true, told: [["cloth.carriers[0].particles", [4, -1]], ["cloth.carriers[0].faces", [10, 0.5]]],
    });
    // Every particle of the empty groups has a face in the first one.
    const groups = [{ particles: [0, 1, 2], faces: [1] }, { particles: [1], faces: [] }, { particles: [2], faces: [8, 9] }];
    const told = [["cloth.carriers[1].faces", []], ["cloth.carriers[2].faces", [8, 9]]];
    assert.deepEqual(read(groups), { usable: true, told });
    // The last particle has none, and every other fault of the cloth is told beside that.
    assert.deepEqual(read([...groups, { particles: [3], faces: [99] }], { thread: new Float64Array(1) }), {
      usable: false, told: [...told, ["cloth.carriers[3].faces", [99]], ["cloth", [0, 0, 1]]],
    });
    assert.deepEqual(read([]), { usable: true, told: [] });
  });

  for (const [closed, apart, title] of [
    [false, 0.021, "carries a narrow sleeve round two sharp bends and past a tube beside it"],
    [true, 0.021, "carries a sleeve on a closed finger past its neighbour"],
    [true, 0.019, "keeps the sleeve on the bending finger when the stationary finger is closer at 19 mm"],
  ] as const)
    it(title, (): void => {
      const skinOf = (bent: boolean) => closed ? finger(bent) : tube(0.0085, 0, 30, bent);
      const sleeve = tube(0.01, 2, 28, false);
      const carried: Float64Array[] = [];
      const bindings: Uint32Array[] = [];
      const worn = [false, true].map((beside): Float64Array => {
        const at = (bent: boolean): Float64Array => {
          const own: Float64Array = skinOf(bent).positions;
          const other: Float64Array = skinOf(false).positions.map((v, i) => i % 3 === 2 ? v + apart : v);
          return beside ? Float64Array.of(...own, ...other) : own;
        };
        const { indices, positions } = skinOf(false);
        const body = {
          positions: at(false),
          indices: beside ? [...indices, ...indices.map((row) => row + positions.length / 3)] : indices,
        };
        const carrier = prepareGarmentCarrying(body);
        assert.ok(carrier.success);
        const bound = carrier.value.bind({ ...wear(sleeve), flat: sleeve.flat });
        assert.ok(bound.success);
        const posed = at(true);
        // Read the same binding before the stretch and contact rounds.
        const sheet = AutoMovieGeometryMeshFollow.prepareSheet(body.indices, body.positions.length / 3);
        const anchors = new Uint32Array(sleeve.positions.length / 3);
        prepareGarmentSettle({
          ...wear(sleeve), chart: sleeve.positions, anchors, flat: sleeve.flat,
          under: [{ touch: prepareGarmentTouch(sheet, body.positions), gap: 0.001, solid: true }],
        });
        bindings.push(anchors);
        const follow = AutoMovieGeometryMeshFollow.prepare(body, sheet, undefined, readSheetLattice(body));
        assert.ok(follow.success);
        const move = follow.value(sleeve.positions, anchors);
        assert.ok(move.success);
        const points = new Float64Array(sleeve.positions.length);
        move.value(posed, points);
        carried.push(points);
        return bound.value(posed, []);
      });
      const [alone, near]: Float64Array[] = worn;
      const bent = skinOf(true);
      const touch = prepareGarmentTouch(AutoMovieGeometryMeshFollow.prepareSheet(bent.indices, bent.positions.length / 3), bent.positions);
      const straight = skinOf(false);
      const neighbour = prepareGarmentTouch(
        AutoMovieGeometryMeshFollow.prepareSheet(straight.indices, straight.positions.length / 3), straight.positions,
      );
      const place: Float64Array = new Float64Array(8);
      const measure = (points: Float64Array) => {
        const gaps: number[] = [];
        let other = Infinity;
        for (let i = 0; i < points.length; i += 3) {
          gaps.push(touch.any(points[i]!, points[i + 1]!, points[i + 2]!, 0.01, place));
          other = Math.min(other, neighbour.any(points[i]!, points[i + 1]!, points[i + 2]! - apart, 0.01, place));
        }
        // The last segment has turned by both bends.
        const middle = (ring: number, axis: number): number =>
          Array.from({ length: SIDES }, (_, side) => points[3 * (ring * SIDES + side) + axis]! / SIDES).reduce((a, b) => a + b);
        const [x, y] = [middle(26, 0) - middle(23, 0), middle(26, 1) - middle(23, 1)];
        const turn = 130 * Math.PI / 180;
        const along = (x * AutoMovieGeometryMath.cos(turn) + y * AutoMovieGeometryMath.sin(turn)) / AutoMovieGeometryMath.hypot(x, y);
        return { minimum: Math.min(...gaps), maximum: Math.max(...gaps), other, along };
      };
      const compare = (poses: Float64Array[]) => {
        const errors = poses[1]!.map((v, i) => Math.abs(v - poses[0]![i]!));
        const peak = Math.max(...errors);
        return { peak, coordinate: errors.indexOf(peak), poses: poses.map(measure) };
      };
      const after = compare(worn);
      const before = compare(carried);
      const describePose = ({ peak, coordinate, poses }: ReturnType<typeof compare>) =>
        `peak ${peak} m at coordinate ${coordinate}, ` + poses.map(({ minimum, maximum, other, along }, i) =>
          `${i ? "paired" : "alone"} ${minimum} to ${maximum} m, neighbour ${other} m, turn cosine ${along}`,
        ).join(", ");
      const changed = bindings[0]!.findIndex((face, i) => face !== bindings[1]![i]);
      const support = changed < 0 ? "Same anchors" :
        `First changed anchor ${changed} from ${bindings[0]![changed]} to ${bindings[1]![changed]}`;
      const detail = `Spacing ${apart} m. ${support}. Before settling ${describePose(before)}. After settling ${describePose(after)}.`;
      for (const [i, value] of near!.entries())
        assert.ok(Math.abs(value - alone![i]!) < 1e-4, `${i}: ${value - alone![i]!} ${detail}`);
      for (const { minimum, maximum, along } of after.poses) {
        assert.ok(minimum >= 0.001 - 1e-6 && maximum <= 0.003, detail);
        assert.ok(along > AutoMovieGeometryMath.cos(5 * Math.PI / 180), detail);
      }
      assert.ok(before.peak < 1e-4, detail);
    });

  it("settles the same carried points when a second finger stays clear of the worn sleeve", () => {
    const skin = finger(false);
    const bent = finger(true);
    const sleeve = tube(0.01, 2, 28, false);
    const beside = skin.positions.map((v, i) => i % 3 === 2 ? v + 0.019 : v);
    const count = skin.positions.length / 3;
    const faces = skin.indices.length / 3;
    const follow = AutoMovieGeometryMeshFollow.prepare(skin, undefined, undefined, readSheetLattice(skin));
    assert.ok(follow.success);
    const carry = follow.value(sleeve.positions);
    assert.ok(carry.success);
    const incoming = new Float64Array(sleeve.positions.length);
    carry.value(bent.positions, incoming);

    // Compare the primary support reads in order. Queries of the stop
    // itself are extra and must not shift the comparison by a particle.
    const reference: number[] = [];
    const width = 6;
    const support: number[] = [];
    function settleWith(paired: boolean) {
      const positions = paired ? Float64Array.of(...skin.positions, ...beside) : skin.positions;
      const indices = paired ? [...skin.indices, ...skin.indices.map((i) => i + count)] : skin.indices;
      const touch = prepareGarmentTouch(AutoMovieGeometryMeshFollow.prepareSheet(indices, positions.length / 3), positions);
      const points = incoming.slice();
      let moving = false;
      let reads = 0;
      let rises = 0;
      let searches = 0;
      let stop = Infinity;
      let first: string | undefined;
      let firstSupport: string | undefined;
      let surfaces = 0;
      const { settle } = prepareGarmentSettle({
        ...wear(sleeve), chart: sleeve.positions, flat: sleeve.flat,
        under: [{ solid: true, gap: 0.001, touch: {
          ...touch,
          near(from, x, y, z, place) {
            const distance = touch.near(from, x, y, z, place);
            if (!moving) return distance;
            if (from >= faces) stop = Math.min(stop, distance);
            else {
              const row = [from, x, y, z, place[7]!, distance];
              const offset = width * reads;
              if (!paired) reference.push(...row);
              else if (first === undefined && row.some((value, i) => value !== reference[offset + i]))
                first = JSON.stringify({
                  reads, rises, searches, stop, row, alone: reference.slice(offset, offset + width),
                });
              ++reads;
            }
            return distance;
          },
          rise(...args) {
            if (!moving) {
              if (!paired) support.push(args[0]);
              else if (firstSupport === undefined && support[surfaces] !== args[0])
                firstSupport = JSON.stringify({ face: surfaces, from: support[surfaces], to: args[0] });
              ++surfaces;
            }
            if (moving) ++rises;
            return touch.rise(...args);
          },
          any(...args) {
            ++searches;
            return touch.any(...args);
          },
        } }],
      });
      touch.pose(paired ? Float64Array.of(...bent.positions, ...beside) : bent.positions);
      moving = true;
      settle(points);
      return { points, firstSupport, surfaces, first, reads, rises, searches, stop };
    }
    const { points: alone, ...baseline } = settleWith(false);
    const { points: paired, ...actual } = settleWith(true);
    const errors = paired.map((v, i) => Math.abs(v - alone[i]!));
    const peak = Math.max(...errors);
    assert.ok(peak < 1e-4, JSON.stringify({ peak, coordinate: errors.indexOf(peak), baseline, actual }));
  });

  it("tells a skin without a face", () => {
    const empty = prepareGarmentCarrying({ positions: skin.positions, indices: [] });
    assert.equal(empty.success, false);
    assert.deepEqual(empty.errors.map(({ path, reason }) => [path, reason]), [
      ["skin.indices", "The skin has no face that may carry cloth."],
    ]);
  });

  it("projects both histories only when the sleeve moves into the neighbouring finger's clearance", () => {
    const skin = finger(false);
    const count = skin.positions.length / 3;
    const sleeve = tube(0.01, 10, 11, false);
    const apex = 3 * (SIDES / 4) + 2;
    for (const apart of [null, 0.021, 0.019]) {
      const indices = apart === null ? skin.indices : [...skin.indices, ...skin.indices.map((v) => v + count)];
      const positions = apart === null ? skin.positions :
        Float64Array.of(...skin.positions, ...skin.positions.map((v, k) => k % 3 === 2 ? v + apart : v));
      const touch = prepareGarmentTouch(AutoMovieGeometryMeshFollow.prepareSheet(indices, positions.length / 3), positions);
      const { settle } = prepareGarmentSettle({
        ...wear(sleeve), chart: sleeve.positions, flat: sleeve.flat,
        under: [{ touch, gap: 0.001, solid: true }],
      });
      const run = (offset: number) => {
        // The first copy is the carried pose. Watch the first write to the
        // crest in each history, before subsequent iterations can overwrite it.
        const first = new Map<number, number[]>();
        let copies = 0;
        class Places extends Float64Array {
          public override slice(start?: number, end?: number) {
            const copy = super.slice(start, end);
            const index = ++copies;
            if (index === 1) return copy;
            return new Proxy(copy, {
              get: (target, key) => key === "set" ? target.set.bind(target) : Reflect.get(target, key, target),
              set(target, key, value: number) {
                if (key === String(apex) && !first.has(index))
                  first.set(index, [target[apex]!, value, points[apex]!]);
                return Reflect.set(target, key, value, target);
              },
            });
          }
        }
        const points: Float64Array = new Places(sleeve.positions.map((v, k) => k % 3 === 2 ? v + offset : v));
        settle(points);
        // At 19 mm only 0.5 mm remains beyond the neutral crest. At
        // 21 mm a 0.4 mm shift leaves 2.1 mm to the stationary finger.
        const height = 0.01 + (apart === 0.019 ? 0 : offset);
        for (const index of [2, 3]) {
          const [from, to, current] = first.get(index)!;
          assert.ok(Math.abs(from! - (0.01 + offset)) < 1e-12);
          assert.ok(Math.abs(to! - height) < 1e-12, JSON.stringify({ apart, offset, index, from, to, current }));
          assert.ok(Math.abs(current! - height) < 1e-12);
        }
        return Float64Array.from(points);
      };
      const displaced = run(0.0004);
      run(0);
      assert.deepEqual(run(0.0004), displaced);
    }
  });

  it("shares lower-layer touch and skips redundant normal and BVH rebuilds across outer layers on identical poses", () => {
    const carrier = prepareGarmentCarrying(skin);
    assert.ok(carrier.success);
    const layer0 = { ...grid(8, 0.02, 0.003), clearance: 0.001 };
    const layer1 = grid(4, 0.02, 0.006);
    const layer2 = grid(4, 0.02, 0.009);
    const bound1 = carrier.value.bind(wear(layer1, [layer0]));
    const bound2 = carrier.value.bind(wear(layer2, [layer0, { ...layer1, clearance: 0.001 }]));
    assert.ok(bound1.success && bound2.success);

    const moved0Raw: Float64Array = grid(8, 0.02, 0.008).positions;
    let reads0: number = 0;
    const watched0: ArrayLike<number> = new Proxy(moved0Raw, {
      get(target: Float64Array, prop: string | symbol): unknown {
        if (prop === "0") ++reads0;
        const value: unknown = Reflect.get(target, prop, target);
        return typeof value === "function" ? value.bind(target) : value;
      },
    });
    const out1: Float64Array = bound1.value(skin.positions, [watched0]);
    const readsAfterLayer1: number = reads0;
    assert.ok(readsAfterLayer1 >= 3, `expected normal+BVH reads on first pose, got ${readsAfterLayer1}`);
    for (let i: number = 2; i < out1.length; i += 3)
      assert.ok(out1[i]! >= 0.009 - 1e-6, `layer1 z=${out1[i]}`);

    // Layer 2 passes the same posed lower layer: shared touch detects unchanged coordinates
    // and skips recomputing layer 0's normals and BVH (only 1 scan read of index 0 during pose()).
    reads0 = 0;
    const out2: Float64Array = bound2.value(skin.positions, [watched0, out1]);
    assert.ok(reads0 <= 2, `expected shared touch pose skip (<= 2 reads of index 0), got ${reads0}`);
    for (let i: number = 2; i < out2.length; i += 3)
      assert.ok(out2[i]! >= 0.01 - 1e-6, `layer2 z=${out2[i]}`);

    // Positive control: mutating moved0Raw in place forces layer 0 recomputation and lifts layer 2 higher.
    for (let i: number = 2; i < moved0Raw.length; i += 3) moved0Raw[i] = 0.014;
    reads0 = 0;
    const out2Raised: Float64Array = bound2.value(skin.positions, [watched0, out1]);
    assert.ok(reads0 >= 3, `expected recompute after in-place mutation, got ${reads0}`);
    for (let i: number = 2; i < out2Raised.length; i += 3)
      assert.ok(out2Raised[i]! >= 0.015 - 1e-6, `raised layer2 z=${out2Raised[i]}`);
  });

  it("skips carry reads on an identical neutral pose and bounds pose reads at 8 and 16 cells", (): void => {
    for (const side of [8, 16]) {
      const support = grid(side, 0.02, 0);
      const cloth = grid(4, 0.02, 0.003);
      const carrier = prepareGarmentCarrying(support);
      assert.ok(carrier.success);
      const bound = carrier.value.bind(wear(cloth));
      assert.ok(bound.success);
      const identity = support.positions.slice();
      const stretched = support.positions.map((v, i) => i % 3 === 0 ? 1.5 * v : v);
      const count = (posed: Float64Array): { reads: number; places: Float64Array } => {
        let reads = 0;
        const watched: ArrayLike<number> = new Proxy(posed, {
          get(target: Float64Array, prop: string | symbol): unknown {
            if (typeof prop === "string" && /^\d+$/.test(prop)) ++reads;
            const value: unknown = Reflect.get(target, prop, target);
            return typeof value === "function" ? value.bind(target) : value;
          },
        });
        const places = bound.value(watched, []);
        return { reads, places };
      };
      const same = count(identity);
      // The identity pose takes the neutral chart without carrying or settling it.
      assert.equal(same.places.length, cloth.positions.length);
      for (let k = 0; k < same.places.length; ++k)
        assert.equal(same.places[k], cloth.positions[k], `side ${side}: identity ${k}`);
      // Repeating the identical pose reads no more than the first.
      assert.equal(count(identity).reads, same.reads);
      const moved = count(stretched);
      assert.ok(moved.reads > same.reads, `side ${side}: identical ${same.reads}, moved ${moved.reads}`);
      assert.ok(moved.places.some((value, k) => value !== same.places[k]), `side ${side}: moved cloth`);
      // Undo after the moved pose returns the exact neutral chart.
      const undone = count(identity);
      for (let k = 0; k < undone.places.length; ++k)
        assert.equal(undone.places[k], cloth.positions[k], `side ${side}: undo ${k}`);
    }
  });
});
