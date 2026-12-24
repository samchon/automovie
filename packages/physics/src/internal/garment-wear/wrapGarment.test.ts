import type { IAutoMovieGarmentCut, IAutoMovieGarmentRing, IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, it } from "vitest";

import type { IGarmentRing } from "./IGarmentRing";
import { claimGarmentRings } from "./claimGarmentRings";
import { placeGarment } from "./placeGarment";
import { prepareGarmentRing } from "./prepareGarmentRing";
import { wrapGarment } from "./wrapGarment";

type Point = [x: number, y: number, z: number];
type Placement = IAutoMovieGarmentCut.IPlacement;

const SIDES: number = 48;
const BACK = { y: 180, z: 0 };

/** A round post from one point to another, closed at both ends, with the ring that states it. */
function post(from: Point, to: Point, radius: number, front: Point): { positions: number[]; indices: number[]; ring: IAutoMovieGarmentRing } {
  const way = to.map((value, k) => value - from[k]!);
  const length: number = Math.hypot(...way);
  const cross = (a: readonly number[], b: readonly number[]): number[] =>
    [a[1]! * b[2]! - a[2]! * b[1]!, a[2]! * b[0]! - a[0]! * b[2]!, a[0]! * b[1]! - a[1]! * b[0]!];
  const side: number[] = cross(way.map((value) => value / length), front);
  const spot = (share: number, turn: number): Point => [0, 1, 2].map((k) => from[k]! + share * way[k]! +
    radius * (Math.cos(turn) * side[k]! + Math.sin(turn) * front[k]!)) as Point;
  const positions: number[] = [];
  const indices: number[] = [];
  const rows: number = 24;
  for (let row: number = 0; row <= rows; ++row)
    for (let i: number = 0; i < SIDES; ++i) {
      positions.push(...spot(row / rows, 2 * Math.PI * i / SIDES));
      if (row === rows) continue;
      const [a, b] = [row * SIDES + i, row * SIDES + (i + 1) % SIDES];
      indices.push(a, b, a + SIDES, b, b + SIDES, a + SIDES);
    }
  const name = ([x, y, z]: Point): IAutoMovieVector3 => ({ x, y, z });
  return {
    positions, indices,
    ring: {
      points: Array.from({ length: SIDES }, (_, i) => name(spot(0.5, 2 * Math.PI * i / SIDES))),
      line: [name(from), name(to)],
      front: name(front),
    },
  };
}

/** Flat pieces, each a net of rows, and what holds them together. */
function wrap(
  pieces: Readonly<Record<string, { xs: readonly number[]; ys: readonly number[]; placement: Partial<Placement> & Pick<Placement, "translation"> }>>,
  wearer: { positions: number[]; indices: number[]; rings: Record<string, IAutoMovieGarmentRing> },
  seams: readonly (readonly [string, number, string, number])[],
  scale: number = 1,
): { at: (id: string, row: number, column: number) => Point; flat: (id: string, row: number, column: number) => { x: number; y: number } } {
  const flat: { x: number; y: number }[] = [];
  const panels: string[] = [];
  const indices: number[] = [];
  const starts: Record<string, number> = {};
  for (const [id, { xs, ys }] of Object.entries(pieces)) {
    const start: number = starts[id] = flat.length;
    for (const [r, y] of ys.entries()) for (const [c, x] of xs.entries()) {
      flat.push({ x, y });
      panels.push(id);
      if (!r || !c) continue;
      const [a, b, d, e] = [start + (r - 1) * xs.length + c - 1, start + (r - 1) * xs.length + c, start + r * xs.length + c - 1, start + r * xs.length + c];
      indices.push(a, b, e, a, e, d);
    }
  }
  const drawOf = (id: string, row: number, column: number): number => {
    const { xs } = pieces[id]!;
    return starts[id]! + row * xs.length + (column < 0 ? xs.length + column : column);
  };
  const placements: Record<string, Placement> = Object.fromEntries(Object.entries(pieces).map(([id, { placement }]) =>
    [id, { pivot: { x: 0, y: 0 }, turn: { y: 0, z: 0 }, ...placement }]));
  const places: Float64Array = placeGarment({ flat, panels }, placements, { x: 0, y: 0, z: 0 }, { x: 1, y: 0, z: 0 });
  wrapGarment({
    topology: {
      flat, panels, indices,
      seams: seams.map(([a, from, b, to]) => ({
        id: `${a}-${b}`, notches: pieces[a]!.ys.map(() => null),
        a: pieces[a]!.ys.map((_, row) => drawOf(a, row, from)), b: pieces[b]!.ys.map((_, row) => drawOf(b, row, to)),
      })) as never,
    },
    placements,
    rings: new Map(Object.entries(wearer.rings).map(([name, ring]) => [name, prepareGarmentRing(ring)!])),
    surfaces: [wearer], places, shut: [], gap: 0.002 * scale, apart: 0.001 * scale,
  });
  return {
    at: (id, row, column) => {
      const draw: number = 3 * drawOf(id, row, column);
      return [places[draw]!, places[draw + 1]!, places[draw + 2]!];
    },
    flat: (id, row, column) => flat[drawOf(id, row, column)]!,
  };
}

const steps = (from: number, to: number, count: number): number[] =>
  Array.from({ length: count + 1 }, (_, i) => from + (to - from) * i / count);
const apart = (a: Point, b: Point): number => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
/** How far a chord of the outline may lie from a round one, for the lanes that the outline has. */
const CHORD: number = 0.004;

describe("wrapGarment", () => {
  /** A front and a back round an upright post, a tenth of the size where asked. */
  function top(scale: number, half: number) {
    const body = post([0, -scale, 0], [0, scale, 0], 0.15 * scale, [0, 0, 1]);
    const xs: number[] = steps(-half * scale, half * scale, 16);
    const ys: number[] = steps(-0.4 * scale, 0.2 * scale, 12);
    const cloth = wrap({
      front: { xs, ys, placement: { translation: { x: 0, y: 0, z: 0.4 * scale }, around: "stem" } },
      back: { xs, ys, placement: { translation: { x: 0, y: 0, z: -0.4 * scale }, turn: BACK, around: "stem" } },
      patch: {
        xs: [-0.05 * scale, 0, 0.05 * scale], ys: [-0.1 * scale, -0.05 * scale, 0],
        placement: { translation: { x: 0, y: 0, z: 0.5 * scale }, around: "stem", layer: 1 },
      },
    }, { ...body, rings: { stem: body.ring } }, [["front", -1, "back", 0], ["front", 0, "back", -1]], scale);
    return { ...cloth, rows: ys.length, columns: xs.length };
  }

  it("closes a front and a back round a post, as wide as their cloth, and lays a patch on the front", () => {
    const { at, rows, columns, flat } = top(1, 0.26);
    const radius: number = 4 * 0.26 / (2 * Math.PI);
    for (let row: number = 0; row < rows; ++row) {
      assert.ok(apart(at("front", row, -1), at("back", row, 0)) < CHORD);
      assert.ok(apart(at("front", row, 0), at("back", row, -1)) < CHORD);
      for (let column: number = 0; column < columns; ++column) {
        const [x, y, z] = at("front", row, column);
        assert.ok(Math.abs(y - flat("front", row, column).y) < 1e-9);
        assert.ok(Math.abs(Math.hypot(x, z) - radius) < CHORD, `${Math.hypot(x, z)}`);
        assert.ok(z > -CHORD);
      }
    }
    for (let row: number = 0; row < 3; ++row) for (let column: number = 0; column < 3; ++column) {
      const [x, , z] = at("patch", row, column);
      assert.ok(z > 0 && Math.hypot(x, z) > radius + 0.001 - CHORD);
    }
    assert.ok(Math.hypot(at("patch", 1, 1)[0], at("patch", 1, 1)[2]) > Math.hypot(at("front", 6, 8)[0], at("front", 6, 8)[2]));
  });

  it("gives a tenth of the size the same shape", () => {
    const [whole, tenth] = [top(1, 0.26), top(0.1, 0.26)];
    for (let row: number = 0; row < whole.rows; ++row) for (let column: number = 0; column < whole.columns; ++column)
      assert.ok(apart(whole.at("front", row, column), tenth.at("front", row, column).map((value) => 10 * value) as Point) < 1e-9);
  });

  it("lays a blanket over a barrel that lies along the ground", () => {
    const body = post([0, 0, -1], [0, 0, 1], 0.3, [0, 1, 0]);
    // The sheet lies level above it, its chart's Y along the barrel.
    const cloth = wrap({
      blanket: {
        xs: steps(-0.4, 0.4, 16), ys: steps(-0.5, 0.5, 10),
        placement: { translation: { x: 0, y: 0.6, z: 0 }, turn: { x: -90, y: 0, z: 0 }, around: "barrel" },
      },
    }, { ...body, rings: { barrel: body.ring } }, []);
    for (let row: number = 0; row <= 10; ++row) {
      const [left, middle, right] = [cloth.at("blanket", row, 0), cloth.at("blanket", row, 8), cloth.at("blanket", row, -1)];
      assert.ok(Math.abs(middle[1] - 0.302) < CHORD && Math.abs(middle[0]) < 1e-9);
      assert.ok(Math.abs(Math.abs(middle[2]) - Math.abs(cloth.flat("blanket", row, 8).y)) < 1e-9);
      // 0.4 m round a barrel of 0.302 m end past its side, one on each.
      assert.ok(left[0] * right[0] < 0 && left[1] < 0.302 * Math.cos(0.4 / 0.302) + CHORD);
    }
  });

  it("parts two legs below a body at the middle between them", () => {
    const legs = [1, -1].map((side) => post([0.1 * side, -1, 0], [0.1 * side, 0, 0], 0.07, [0, 0, 1]));
    const trunk = post([0, 0, 0], [0, 0.6, 0], 0.17, [0, 0, 1]);
    const all = [...legs, trunk];
    const starts: number[] = all.map((_, i) => all.slice(0, i).reduce((sum, { positions }) => sum + positions.length / 3, 0));
    const wearer = {
      positions: all.flatMap(({ positions }) => positions),
      indices: all.flatMap(({ indices }, i) => indices.map((k) => k + starts[i]!)),
      rings: { left: legs[0]!.ring, right: legs[1]!.ring, trunk: trunk.ring },
    };
    const xs: number[] = steps(-0.1, 0.17, 12);
    const ys: number[] = steps(-0.8, 0.2, 20);
    const cloth = wrap(Object.fromEntries([1, -1].flatMap((side) => [1, -1].map((face) => [
      `${side}${face}`,
      {
        xs: side * face > 0 ? xs : xs.map((x) => -x).reverse(), ys,
        placement: { translation: { x: 0.1 * side, y: 0, z: 0.3 * face }, turn: face > 0 ? { y: 0, z: 0 } : BACK, around: side > 0 ? "left" : "right" },
      },
    ]))), wearer, []);
    for (const side of [1, -1]) for (const face of [1, -1]) for (let row: number = 0; row <= 20; ++row) for (let column: number = 0; column <= 12; ++column) {
      const [x] = cloth.at(`${side}${face}`, row, column);
      assert.ok(x * side > -1e-6, `${side} ${face} ${row} ${column}: ${x}`);
    }
  });
});

describe("claimGarmentRings", () => {
  const rings: ReadonlyMap<string, IGarmentRing> = new Map(Object.entries({
    trunk: post([0, 0, 0], [0, 0.5, 0], 0.15, [0, 0, 1]),
    arm: post([0.19, 0.4, 0], [0.25, -0.1, 0], 0.045, [0, 0, 1]),
    leg: post([0.09, -0.8, 0], [0.09, 0, 0], 0.06, [0, 0, 1]),
  }).map(([name, { ring }]) => [name, prepareGarmentRing(ring)!]));

  it("goes on with a part that carries on at the end, and leaves out one that joins at the side", () => {
    const { ownerOf } = claimGarmentRings(rings, ["trunk"]);
    assert.equal(ownerOf({ x: 0, y: 0.2, z: 0.15 }), 0);
    assert.equal(ownerOf({ x: 0.09, y: -0.5, z: 0.06 }), 0);
    assert.equal(ownerOf({ x: 0.27, y: 0.1, z: 0 }), -1);
  });

  it("gives a part that is named to that name", () => {
    const { ownerOf, beside } = claimGarmentRings(rings, ["trunk", "arm", "leg"]);
    assert.equal(ownerOf({ x: 0.27, y: 0.1, z: 0 }), 1);
    assert.equal(ownerOf({ x: 0.09, y: -0.5, z: 0.06 }), 2);
    assert.deepEqual(beside, [[], [], []]);
  });
});

describe("prepareGarmentRing", () => {
  it("has no part where the line is a point or the curve lies on it", () => {
    const { ring } = post([0, 0, 0], [0, 1, 0], 0.1, [0, 0, 1]);
    assert.equal(prepareGarmentRing({ ...ring, line: [ring.line[0]!, ring.line[0]!] }), null);
    assert.equal(prepareGarmentRing({ ...ring, points: [ring.line[0]!, ring.line[0]!, ring.line[0]!] }), null);
  });

  it("goes straight on past both ends and counts its levels from the curve", () => {
    const ring = prepareGarmentRing(post([0, 0, 0], [0, 1, 0], 0.1, [0, 0, 1]).ring)!;
    assert.ok(Math.abs(ring.nearest({ x: 0.1, y: 1.4, z: 0 }, true).level - 0.9) < 1e-12);
    assert.ok(Math.abs(ring.frame(0.9).origin.y - 1.4) < 1e-12);
    assert.equal(ring.nearest({ x: 0.1, y: 1.4, z: 0 }, false).inside, 0);
  });
});
