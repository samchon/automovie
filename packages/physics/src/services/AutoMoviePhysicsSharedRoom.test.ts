import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMoviePhysicsSharedRoom } from "./AutoMoviePhysicsSharedRoom";
import { AutoMoviePhysicsSurfaceCrossing } from "./AutoMoviePhysicsSurfaceCrossing";
import { AutoMoviePhysicsSurfaceGap } from "./AutoMoviePhysicsSurfaceGap";

type Point = readonly [number, number, number];

/** A body as the tests write it, its triangles turned outward. */
interface IBody {
  readonly positions: readonly number[];
  readonly indices: readonly number[];
}

const LIMIT: number = 0.002;
/** Metres that posing at a kilometre and a few sums may change. */
const SLIGHT: number = 1e-9;
const PLACES: readonly Point[] = [[0, 0, 0], [1000, -1000, 500]];

/** A box between two corners. */
function box(low: Point, high: Point): IBody {
  const positions: number[] = [];
  for (let i: number = 0; i < 8; ++i)
    for (let axis: number = 0; axis < 3; ++axis)
      positions.push((i & (1 << axis) ? high : low)[axis]!);
  return {
    positions,
    indices: [
      0, 2, 1, 1, 2, 3, 4, 5, 6, 5, 7, 6, 0, 1, 4, 1, 5, 4,
      2, 6, 3, 3, 6, 7, 0, 4, 2, 2, 4, 6, 1, 3, 5, 3, 7, 5,
    ],
  };
}

/**
 * A bar along x whose section is one half of the unit square, below its diagonal or above it. The
 * box of either half is the box of the whole square.
 */
function bar(from: number, to: number, half: "below" | "above", shift: number = 0): IBody {
  const section: readonly (readonly [number, number])[] =
    half === "below" ? [[0, 0], [1, 0], [0, 1]] : [[1, 1], [0, 1], [1, 0]];
  return {
    positions: [from, to].flatMap((x) => section.flatMap(([y, z]) => [x, y + shift, z + shift])),
    indices: [0, 2, 1, 3, 4, 5, 0, 1, 4, 0, 4, 3, 1, 2, 5, 1, 5, 4, 2, 0, 3, 2, 3, 5],
  };
}

/** The upper bar, sunk into the lower one by a depth across the plane between them. */
function sunk(depth: number): IBody {
  return bar(0, 2, "above", -depth * Math.SQRT1_2);
}

/** Several bodies as one surface. */
function join(...bodies: readonly IBody[]): IBody {
  const positions: number[] = [];
  const indices: number[] = [];
  for (const body of bodies) {
    const first: number = positions.length / 3;
    positions.push(...body.positions);
    indices.push(...body.indices.map((vertex: number): number => first + vertex));
  }
  return { positions, indices };
}

/** The same surface with its front behind. */
function turned({ positions, indices }: IBody): IBody {
  return { positions, indices: [...indices].reverse() };
}

/** The same surface with four triangles for each, which share their corners. */
function quarter(body: IBody): IBody {
  const positions: number[] = [...body.positions];
  const middles: Map<string, number> = new Map();
  const between = (a: number, b: number): number => {
    const edge: string = `${Math.min(a, b)} ${Math.max(a, b)}`;
    const known: number | undefined = middles.get(edge);
    if (known !== undefined) return known;
    const middle: number = positions.length / 3;
    middles.set(edge, middle);
    for (let axis: number = 0; axis < 3; ++axis)
      positions.push((positions[3 * a + axis]! + positions[3 * b + axis]!) / 2);
    return middle;
  };
  const indices: number[] = [];
  for (let i: number = 0; i < body.indices.length; i += 3) {
    const [a, b, c] = [body.indices[i]!, body.indices[i + 1]!, body.indices[i + 2]!];
    const [ab, bc, ca] = [between(a, b), between(b, c), between(c, a)];
    indices.push(a, ab, ca, ab, b, bc, ca, bc, c, ab, bc, ca);
  }
  return { positions, indices };
}

function put(
  { positions, indices }: IBody,
  { at = [0, 0, 0], mirrored = false, closed = true, error = 0 }: {
    readonly at?: Point;
    /** Turn it round along x, about the middle of a body from 0 to 1. */
    readonly mirrored?: boolean;
    readonly closed?: boolean;
    readonly error?: number;
  } = {},
): AutoMoviePhysicsSurfaceCrossing.ISurface {
  return AutoMoviePhysicsSurfaceCrossing.place({
    shape: AutoMoviePhysicsSurfaceCrossing.prepareShape({ positions, indices, closed }),
    frame: [mirrored ? -1 : 1, 0, 0, 0, 1, 0, 0, 0, 1, at[0] + (mirrored ? 1 : 0), at[1], at[2]],
    error,
  });
}

function judge(
  a: AutoMoviePhysicsSurfaceCrossing.ISurface,
  b: AutoMoviePhysicsSurfaceCrossing.ISurface,
  budget: number = Infinity,
  limit: number = LIMIT,
): AutoMoviePhysicsSharedRoom.IVerdict {
  return AutoMoviePhysicsSharedRoom.judge({
    a: { surface: a },
    b: { surface: b },
    tolerance: limit,
    budget,
  });
}

/** A body around the origin, each triangle turned away from it. */
function around(positions: readonly number[], triangles: readonly Point[]): IBody {
  const at = (vertex: number, axis: number): number => positions[3 * vertex + (axis % 3)]!;
  return {
    positions,
    indices: triangles.flatMap(([a, b, c]): Point => {
      let volume: number = 0;
      for (let axis: number = 0; axis < 3; ++axis)
        volume +=
          at(a, axis) *
          (at(b, axis + 1) * at(c, axis + 2) - at(b, axis + 2) * at(c, axis + 1));
      return volume > 0 ? [a, b, c] : [a, c, b];
    }),
  };
}

/** A prism along z, from -1 to 1, over a star with tips at 1 on each axis and inner corners at (d, d). */
function star(d: number): IBody {
  const ring: readonly (readonly [number, number])[] = [
    [1, 0], [d, d], [0, 1], [-d, d], [-1, 0], [-d, -d], [0, -1], [d, -d],
  ];
  const positions: number[] = [-1, 1].flatMap((z) => [...ring.flatMap(([x, y]) => [x, y, z]), 0, 0, z]);
  return around(positions, ring.flatMap((_, i): Point[] => {
    const next: number = (i + 1) % 8;
    return [[i, next, 9 + i], [next, 9 + next, 9 + i], [8, i, next], [17, 9 + i, 9 + next]];
  }));
}

/** A cube from -1 to 1, the middle of each side pushed in until it is this far from the origin. */
function dented(d: number): IBody {
  const { positions } = box([-1, -1, -1], [1, 1, 1]);
  const middles: readonly number[] = [0, 1, 2].flatMap((axis) =>
    [-d, d].flatMap((way) => [0, 1, 2].map((one) => (one === axis ? way : 0))),
  );
  return around([...positions, ...middles], [0, 1, 2].flatMap((axis) => [0, 1].flatMap((high) => {
    const [u, v]: readonly number[] = [1 << (axis + 1) % 3, 1 << (axis + 2) % 3];
    const from: number = high << axis;
    const ring: readonly number[] = [from, from + u!, from + u! + v!, from + v!];
    return ring.map((corner, i): Point => [8 + 2 * axis + high, corner, ring[(i + 1) % 4]!]);
  })));
}

/** Metres from a point to the nearest plane of a convex body, negative outside of it. */
function depthIn({ positions, indices }: IBody, point: Point): number {
  let least: number = Infinity;
  for (let i: number = 0; i < indices.length; i += 3) {
    const at = (corner: number, axis: number): number =>
      positions[3 * indices[i + corner]! + (axis % 3)]!;
    const side = (corner: number, axis: number): number => at(corner, axis) - at(0, axis);
    const normal: number[] = [0, 1, 2].map((axis: number): number =>
      side(1, axis + 1) * side(2, axis + 2) - side(1, axis + 2) * side(2, axis + 1),
    );
    let along: number = 0;
    for (let axis: number = 0; axis < 3; ++axis) along += normal[axis]! * (at(0, axis) - point[axis]!);
    least = Math.min(least, along / Math.hypot(...normal));
  }
  return least;
}

/** Require a common ball that the planes of two convex bodies confirm and that fits their room. */
function expectShared(
  verdict: AutoMoviePhysicsSharedRoom.IVerdict,
  bodies: readonly IBody[],
  greatest: number,
  at: Point = [0, 0, 0],
): void {
  assert.ok(verdict.type === "shared", verdict.type);
  const { point, depth } = verdict;
  assert.ok(depth > LIMIT && depth <= greatest + SLIGHT, `${depth} of ${greatest}`);
  const home: Point = [point[0] - at[0], point[1] - at[1], point[2] - at[2]];
  for (const body of bodies)
    assert.ok(depthIn(body, home) >= depth - SLIGHT, `${depth} at ${home.join(" ")}`);
}

const CUBE: IBody = box([0, 0, 0], [1, 1, 1]);
const LONG: IBody = bar(0, 2, "below");
/** The radius of the circle in a triangle with a right angle and two sides of 1 m. */
const IN_BAR: number = 1 - Math.SQRT1_2;

describe("AutoMoviePhysicsSharedRoom.judge", () => {
  test("finds the room of equal, contained and overlapping bodies, near and far", () => {
    // The edges of this body are diagonals of the sides of the cube.
    const four: IBody = {
      positions: [0, 0, 0, 1, 1, 0, 1, 0, 1, 0, 1, 1],
      indices: [0, 1, 2, 0, 3, 1, 0, 2, 3, 1, 3, 2],
    };
    const rows: readonly (readonly [string, IBody, IBody, number])[] = [
      ["equal cubes", CUBE, CUBE, 0.5],
      ["equal bars", LONG, LONG, IN_BAR],
      ["bars that overlap along their axis", LONG, bar(1, 3, "below"), IN_BAR],
      ["a body on the diagonals of a cube", CUBE, four, 1 / (2 * Math.sqrt(3))],
      ["a body within", CUBE, box([0.4, 0.4, 0.4], [0.6, 0.6, 0.6]), 0.1],
      ["a body within that shares a side", CUBE, box([0, 0.25, 0.25], [0.5, 0.75, 0.75]), 0.25],
      ["bars that cross", box([-5, -0.1, -0.1], [5, 0.1, 0.1]), box([-0.1, 0, -5], [0.1, 0.2, 5]), 0.05],
      ["a pin through a plate", box([-1, -1, -0.1], [1, 1, 0.1]), box([-0.05, -0.05, -2], [0.05, 0.05, 2]), 0.05],
    ];
    for (const [name, one, other, greatest] of rows)
      for (const at of PLACES)
        for (const [first, second] of [[one, other], [other, one]] as const) {
          const verdict = judge(put(first, { at }), put(second, { at }));
          assert.equal(verdict.type, "shared", `${name} at ${at[0]} m`);
          expectShared(verdict, [one, other], greatest, at);
        }
  });

  test("tells no room of bodies that touch or stand apart, and the gap tells which", () => {
    const corner: IBody = join(box([-1, -1, -1], [2, 0, 2]), box([-1, 0, -1], [0, 1, 2]));
    const rows: readonly (readonly [string, IBody, IBody, boolean])[] = [
      ["cubes face to face", CUBE, box([1, 0, 0], [2, 1, 1]), false],
      ["bars end to end", LONG, bar(2, 4, "below"), false],
      // Both halves have the box of the whole, so only their faces tell that they touch.
      ["two halves of a box", LONG, bar(0, 2, "above"), false],
      ["a cube in a corner", corner, CUBE, false],
      ["two halves drawn apart", LONG, bar(0, 2, "above", 0.1), true],
      ["cubes far from each other", CUBE, box([5, 0, 0], [6, 1, 1]), true],
    ];
    for (const [name, one, other, apart] of rows)
      for (const at of PLACES)
        for (const [first, second] of [[one, other], [other, one]] as const) {
          const [a, b] = [put(first, { at }), put(second, { at })];
          assert.equal(judge(a, b).type, "none", `${name} at ${at[0]} m`);
          assert.equal(AutoMoviePhysicsSurfaceGap.prove({ a, b }) !== null, apart, name);
        }
  });

  test("tells a layer by the ball that fits into it, on both sides of the limit", () => {
    for (const at of PLACES) {
      const ask = (radius: number): AutoMoviePhysicsSharedRoom.IVerdict =>
        judge(put(LONG, { at }), put(sunk(2 * radius), { at }));
      for (const share of [0.9, 0.99, 0.999]) assert.equal(ask(share * LIMIT).type, "none", `${share}`);
      for (const share of [1.001, 1.01, 1.06, 1.3])
        expectShared(ask(share * LIMIT), [LONG, sunk(2 * share * LIMIT)], share * LIMIT, at);
    }
  });

  test("tells a room whose greatest ball rests on inward edges or corners alone", () => {
    const whole: IBody = box([-2, -2, -2], [2, 2, 2]);
    // From the origin each way comes nearer to one of the four edges, or of the six corners.
    const edges = ([x, y]: Point): number => Math.hypot(0.1 - Math.abs(x), 0.1 - Math.abs(y));
    const corners = (point: Point): number =>
      Math.min(...[0, 1, 2].map((axis) =>
        Math.hypot(...point.map((value, i) => (i === axis ? 0.3 - Math.abs(value) : value))),
      ));
    for (const [body, greatest, distance] of [
      [star(0.1), 0.1 * Math.SQRT2, edges],
      [dented(0.3), 0.3, corners],
    ] as const)
      for (const other of [body, whole])
        for (const [first, second] of [[body, other], [other, body]] as const) {
          const [a, b] = [put(first), put(second)];
          const found = judge(a, b, Infinity, 0.92 * greatest);
          assert.ok(found.type === "shared", found.type);
          assert.ok(found.depth > 0.92 * greatest && found.depth <= greatest + SLIGHT);
          assert.ok(distance(found.point) >= found.depth - SLIGHT);
          assert.equal(judge(a, b, Infinity, 1.08 * greatest).type, "none");
        }
  });

  test("bounds a room by the surface of a piece that lies inside its body", () => {
    const inner: IBody = box([0.4, 0.4, 0.4], [0.6, 0.6, 0.6]);
    const nested: IBody = join(CUBE, inner);
    const lapped: IBody = join(CUBE, box([0.5, 0, 0], [1.5, 1, 1]));
    const both: IBody = box([0.6, 0.2, 0.2], [0.9, 0.8, 0.8]);
    for (const [one, other, greatest] of [[nested, inner, 0.1], [lapped, both, 0.15]] as const)
      for (const [first, second] of [[one, other], [other, one]] as const)
        expectShared(judge(put(first), put(second)), [other], greatest);
    // The side of the inner piece cuts this one into two layers of 0.03.
    const across: IBody = box([0.57, 0.45, 0.45], [0.63, 0.55, 0.55]);
    assert.equal(judge(put(nested), put(across), Infinity, 0.016).type, "none");
    assert.equal(judge(put(nested), put(across), Infinity, 0.014).type, "shared");
  });

  test("asks each place by the labels beside it", () => {
    const bar: IBody = box([-1, -0.5, -0.5], [1, 0.5, 0.5]);
    /** 0 at the end below and 1 at the end above. */
    const labels: readonly number[] = Array.from({ length: 8 }, (_, i) => i & 1);
    const ask = (
      other: IBody,
      allowances: readonly AutoMoviePhysicsSurfaceCrossing.IJudgedAllowance[],
      only?: readonly number[],
      give?: number,
    ): AutoMoviePhysicsSharedRoom.IVerdict =>
      AutoMoviePhysicsSharedRoom.judge({
        a: { surface: put(bar), labels, only },
        b: { surface: put(other) },
        allowances,
        give,
        tolerance: LIMIT,
        budget: Infinity,
      });
    // No ball in the bar is greater than 0.5.
    const admitted = ask(bar, [{ depth: 0.5 }]);
    assert.ok(admitted.type === "shared" && admitted.permitted && admitted.allowed === 0.5);
    assert.ok(admitted.depth > LIMIT && admitted.depth <= 0.5 + SLIGHT);
    assert.equal(ask(bar, [], undefined, 0.5).type, "none");
    const named = ask(bar, [{ a: [0], depth: 0.5 }]);
    assert.ok(named.type === "shared" && !named.permitted && named.allowed === 0);
    // The three weights of a place are one in all, so the greatest is a third at the least.
    assert.ok(named.point[0] >= -1 / 3 - SLIGHT, `${named.point[0]}`);

    // This block goes 0.2 into the top of the lower end.
    const block: IBody = box([-1.1, 0.3, -0.25], [-0.6, 0.8, 0.25]);
    const lower = ask(block, [{ a: [0], depth: 0.2 }]);
    assert.ok(lower.type === "shared" && lower.permitted && lower.allowed === 0.2);
    for (const allowances of [[], [{ a: [1], depth: 0.2 }]] as const) {
      const refused = ask(block, allowances);
      assert.ok(refused.type === "shared" && !refused.permitted && refused.allowed === 0);
    }
    assert.equal(ask(block, [], [1]).type, "none");
    const owned = ask(block, [], [0]);
    assert.ok(owned.type === "shared" && !owned.permitted);
  });

  test("holds no room in an open surface", () => {
    for (const [a, b] of [[false, true], [true, false], [false, false]] as const)
      assert.deepEqual(judge(put(CUBE, { closed: a }), put(CUBE, { closed: b })), {
        type: "unsupported",
        tests: 0,
      });
  });

  test("finds the body of a surface that is mirrored or turned inside out", () => {
    const long: IBody = bar(0, 1, "below");
    const above: IBody = bar(0, 1, "above");
    const far: IBody = box([9, 0, 0], [10, 1, 1]);
    for (const same of [
      put(long, { mirrored: true }),
      put(turned(long)),
      // Beside another body the side of a turned one is not known beforehand.
      put(join(turned(long), far)),
    ]) {
      expectShared(judge(same, put(long)), [long], IN_BAR);
      expectShared(judge(put(long), same), [long], IN_BAR);
      assert.equal(judge(same, put(above)).type, "none");
      assert.equal(judge(put(above), same).type, "none");
    }
  });

  test("leaves a cavity to the body that fills it, and tells one that is greater", () => {
    const hollow: IBody = join(CUBE, turned(box([0.2, 0.2, 0.2], [0.8, 0.8, 0.8])));
    assert.equal(judge(put(hollow), put(box([0.2, 0.2, 0.2], [0.8, 0.8, 0.8]))).type, "none");
    const greater: IBody = box([0.1, 0.1, 0.1], [0.9, 0.9, 0.9]);
    // The greatest ball rests on three sides of the greater body and on a corner of the cavity.
    const verdict = judge(put(hollow), put(greater));
    expectShared(verdict, [CUBE, greater], (0.1 * Math.sqrt(3)) / (1 + Math.sqrt(3)));
    assert.ok(verdict.type === "shared");
    const out: number[] = verdict.point.map((value: number): number => Math.max(0.2 - value, value - 0.8, 0));
    assert.ok(Math.hypot(...out) >= verdict.depth - SLIGHT);
  });

  test("leaves a pair open where the error of the vertices could hide a room", () => {
    const error: number = LIMIT / 2;
    assert.equal(judge(put(LONG, { error }), put(bar(0, 2, "above"), { error })).type, "open");
    assert.equal(judge(put(LONG, { error }), put(sunk(2.6 * LIMIT), { error })).type, "open");
    // A room far greater than the error is told, by what is left of it at the worst.
    expectShared(judge(put(CUBE, { error }), put(CUBE, { error })), [CUBE], 0.5 - 2 * error);
  });

  test("keeps a missing face section open without losing an independent room or box proof", () => {
    // Split the slanted triangle (1, 2, 5) at a point just inside its diagonal (1, 5).
    // All three triangles still lie on y + z = 1, where the opposite bar touches.
    const split = (offset: number): IBody => ({
      positions: [...LONG.positions, 1 - offset, 0.5, 0.5],
      indices: [...LONG.indices.slice(0, 12), 1, 2, 6, 2, 5, 6, 5, 1, 6, ...LONG.indices.slice(15)],
    });
    const other = put(bar(0, 2, "above"));
    assert.equal(judge(put(split(0.125)), other).type, "none");
    for (const offset of [1e-13, 1e-11, 1e-9]) {
      const body: IBody = split(offset);
      const one = put(body);
      for (const [a, b] of [[one, other], [other, one]] as const)
        assert.equal(judge(a, b).type, "open", `offset ${offset}`);
      assert.deepEqual(judge(one, put(bar(4, 6, "above"))), { type: "none", tests: 0 });
      expectShared(judge(one, put(LONG)), [LONG], IN_BAR);
    }
  });

  test("ends with every budget that is too small, and tells the same with enough", () => {
    const [a, b] = [put(LONG), put(bar(0, 2, "above"))];
    const none = judge(a, b);
    assert.equal(none.type, "none");
    assert.ok(none.tests > 0);
    assert.deepEqual(judge(a, b, none.tests), none);
    for (let budget: number = 0; budget < none.tests; ++budget) {
      const short = judge(a, b, budget);
      assert.equal(short.type, "budget");
      assert.ok(short.tests <= budget);
    }
    const [one, other] = [put(LONG), put(LONG)];
    const shared = judge(one, other);
    assert.deepEqual(judge(one, other, shared.tests), shared);
    assert.equal(judge(one, other, 0).type, "budget");
    for (let budget: number = 1; budget < shared.tests; ++budget) {
      // A place that is known is told although the tests end before a deeper one is.
      const short = judge(one, other, budget);
      assert.ok(short.tests <= budget);
      if (short.type !== "budget") expectShared(short, [LONG], IN_BAR);
    }
  });

  test("settles a diagonal contact without walking its length at the drawing tolerance", () => {
    const [a, b] = [put(LONG), put(bar(0, 2, "above"))];
    // Eight faces, twelve edges and six corners on each bar. Allow a full pass over the
    // opposite features per feature, in both orders. A walk along 2 m at 1e-5 m takes 200000.
    const features: number = 8 + 12 + 6;
    const budget: number = 2 * features * features;
    for (const limit of [LIMIT, 1e-5]) {
      const verdict = judge(a, b, budget, limit);
      assert.equal(verdict.type, "none", `${verdict.tests} tests at ${limit} m`);
      assert.ok(verdict.tests <= budget);
    }
  });

  test("works along a seam by its triangles, neither by their pairs nor by the limit", () => {
    const spend = (one: IBody, other: IBody, limit: number): number => {
      const verdict = judge(put(one), put(other), Infinity, limit);
      assert.equal(verdict.type, "none");
      return verdict.tests;
    };
    const [lower, upper] = [LONG, bar(0, 2, "above")].map((body: IBody): IBody => quarter(quarter(body)));
    const coarse: number = spend(lower!, upper!, LIMIT);
    // Four times the triangles have sixteen times the pairs, of which the seam needs a few each.
    assert.ok(spend(quarter(lower!), quarter(upper!), LIMIT) < 8 * coarse);
    // Dividing the seam down to the limit would cost a thousand times as much along each side.
    assert.ok(spend(lower!, upper!, LIMIT / 1000) <= 2 * coarse);
  });
});
