import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { upperSum } from "../internal/clearance/upperSum";
import type { ICrossingDirection } from "../internal/surface-crossing/ICrossingDirection";
import { findCrossedEdges } from "../internal/surface-crossing/findCrossedEdges";
import { findCrossingTouches } from "../internal/surface-crossing/findCrossingTouches";
import { judgeUnsteadySides } from "../internal/surface-crossing/judgeUnsteadySides";
import { listCrossingRegions } from "../internal/surface-crossing/listCrossingRegions";
import { measureCrossedSides } from "../internal/surface-crossing/measureCrossedSides";
import { measureInsideDepth } from "../internal/surface-crossing/measureInsideDepth";
import { placeCrossingShape } from "../internal/surface-crossing/placeCrossingShape";
import { poseCrossingPart } from "../internal/surface-crossing/poseCrossingPart";
import { prepareCrossingLaw } from "../internal/surface-crossing/prepareCrossingLaw";
import { prepareCrossingWalk } from "../internal/surface-crossing/prepareCrossingWalk";
import { AutoMoviePhysicsSurfaceCrossing } from "./AutoMoviePhysicsSurfaceCrossing";
import { AutoMoviePhysicsSurfaceGap } from "./AutoMoviePhysicsSurfaceGap";

type Point = readonly [number, number, number];
/** A part with its own shape, as the tests write it. */
type Part = AutoMoviePhysicsSurfaceCrossing.IShapeProps &
  Omit<AutoMoviePhysicsSurfaceCrossing.IPart, "shape">;

const TOLERANCE: number = 0.002;
const PLENTY: number = 1_000_000;

/** A box between two corners, its triangles turned outward. */
function box(low: Point, high: Point, more: Partial<Part> = {}): Part {
  const positions: number[] = [];
  for (let i: number = 0; i < 8; ++i)
    for (let axis: number = 0; axis < 3; ++axis)
      positions.push((i & (1 << axis) ? high : low)[axis]!);
  const indices: number[] = [
    0, 2, 1, 1, 2, 3, 4, 5, 6, 5, 7, 6, 0, 1, 4, 1, 5, 4,
    2, 6, 3, 3, 6, 7, 0, 4, 2, 2, 4, 6, 1, 3, 5, 3, 7, 5,
  ];
  return { positions, indices, closed: true, error: 0, ...more };
}

/** An open sheet over four corners in turn. */
function sheet(corners: readonly Point[], more: Partial<Part> = {}): Part {
  return {
    positions: corners.flat(),
    indices: [0, 1, 2, 0, 2, 3],
    closed: false,
    error: 0,
    ...more,
  };
}

/** The same surface with four triangles for each, which share their corners. */
function quarter(part: Part): Part {
  const positions: number[] = Array.from(part.positions);
  const middles: Map<string, number> = new Map();
  const between = (a: number, b: number): number => {
    const edge: string = `${Math.min(a, b)} ${Math.max(a, b)}`;
    let middle: number | undefined = middles.get(edge);
    if (middle === undefined) {
      middle = positions.length / 3;
      middles.set(edge, middle);
      for (let axis: number = 0; axis < 3; ++axis)
        positions.push((positions[3 * a + axis]! + positions[3 * b + axis]!) / 2);
    }
    return middle;
  };
  const indices: number[] = [];
  for (let i: number = 0; i < part.indices.length; i += 3) {
    const [a, b, c] = [part.indices[i]!, part.indices[i + 1]!, part.indices[i + 2]!];
    const [ab, bc, ca] = [between(a, b), between(b, c), between(c, a)];
    indices.push(a, ab, ca, ab, b, bc, ca, bc, c, ab, bc, ca);
  }
  return { ...part, positions, indices };
}

/** The frames of parts that are only shifted. */
function shifted(...origins: readonly Point[]): Float64Array {
  return Float64Array.from(
    origins.flatMap((origin: Point): number[] => [1, 0, 0, 0, 1, 0, 0, 0, 1, ...origin]),
  );
}

function take({ positions, indices, closed, ...rest }: Part): AutoMoviePhysicsSurfaceCrossing.IPart {
  return {
    shape: AutoMoviePhysicsSurfaceCrossing.prepareShape({ positions, indices, closed }),
    ...rest,
  };
}

function prepare(
  parts: readonly Part[],
  more: Partial<AutoMoviePhysicsSurfaceCrossing.IProps> = {},
): AutoMoviePhysicsSurfaceCrossing.ISession {
  return AutoMoviePhysicsSurfaceCrossing.prepare({
    parts: parts.map(take),
    exclusions: [],
    gives: [],
    tolerance: TOLERANCE,
    ...more,
  });
}

function read(
  parts: readonly Part[],
  places: Float64Array,
  more: Partial<AutoMoviePhysicsSurfaceCrossing.IProps> = {},
): AutoMoviePhysicsSurfaceCrossing.IRead {
  return prepare(parts, more).read({ places, budget: PLENTY });
}

function near(actual: number, expected: number, within: number): void {
  assert.ok(Math.abs(actual - expected) <= within, `${actual} is not ${expected}`);
}

const BIG: Part = box([0, 0, 0], [1, 1, 1]);
const SMALL: Part = box([0, 0, 0], [0.5, 0.5, 0.5]);

/** Several bodies as one part. */
function join(...parts: readonly Part[]): Part {
  const positions: number[] = [];
  const indices: number[] = [];
  for (const part of parts) {
    const first: number = positions.length / 3;
    for (let i: number = 0; i < part.positions.length; ++i) positions.push(part.positions[i]!);
    for (let i: number = 0; i < part.indices.length; ++i) indices.push(first + part.indices[i]!);
  }
  return { positions, indices, closed: true, error: 0 };
}

/** The same surface with its front behind. */
function turned(part: Part): Part {
  return { ...part, indices: Array.from(part.indices).reverse() };
}

function put({ positions, indices, closed, error }: Part, frame: ArrayLike<number>) {
  return AutoMoviePhysicsSurfaceCrossing.place({
    shape: AutoMoviePhysicsSurfaceCrossing.prepareShape({ positions, indices, closed }), frame, error,
  });
}

/**
 * Require one verdict of `judge` and of a session, in either order, from either side of each open
 * sheet, at the origin and far from it.
 */
function expectVerdict(
  one: Part,
  other: Part,
  type: "clear" | "open" | "beyond",
  depth: number = 0,
): void {
  const sides = (part: Part): readonly Part[] => (part.closed ? [part] : [part, turned(part)]);
  for (const away of [0, 1000])
    for (const first of sides(one))
      for (const second of sides(other))
        for (const parts of [[first, second], [second, first]] as const) {
          const places: Float64Array = shifted([away, 0, 0], [away, 0, 0]);
          const verdict = AutoMoviePhysicsSurfaceCrossing.judge({
            a: { surface: put(parts[0], places.subarray(0, 12)) },
            b: { surface: put(parts[1], places.subarray(12)) },
            tolerance: TOLERANCE,
            budget: PLENTY,
          });
          assert.equal(verdict.type, type, `at ${away} m`);
          const { findings, left } = read(parts, places);
          assert.deepEqual(left, type === "open" ? [{ a: 0, b: 1, reason: "error" }] : []);
          assert.equal(findings.length, type === "beyond" ? 1 : 0);
          if (verdict.type !== "beyond") continue;
          near(verdict.depth, depth, 1e-10);
          assert.equal(findings[0]!.depth, verdict.depth);
        }
}

describe("AutoMoviePhysicsSurfaceCrossing", () => {
  test("tells a depth of twice the tolerance and none of half of it, near and far, small and large", () => {
    for (const size of [0.001, 1, 1000])
      for (const away of [0, 1000]) {
        const parts: Part[] = [BIG, SMALL].map((part) => ({
          ...part,
          positions: Array.from(part.positions, (value: number): number => value * size),
        }));
        const tolerance: number = TOLERANCE * size;
        const at = (depth: number) =>
          read(
            parts,
            shifted([away, away, -away], [away + size - depth, away + size / 4, size / 4 - away]),
            { tolerance },
          );
        const deep = at(2 * tolerance);
        assert.equal(deep.findings.length, 1);
        const [finding] = deep.findings;
        near(finding!.depth, 2 * tolerance, 1e-12 * Math.max(1, away));
        assert.equal(finding!.permitted, false);
        near(finding!.cut!, 2 * size, 1e-9 * size + 1e-10 * away);
        assert.deepEqual(deep.left, []);
        for (const depth of [tolerance / 2, 0, -tolerance]) {
          const light = at(depth);
          assert.deepEqual([light.findings, light.left], [[], []]);
        }
      }
  });

  test("finds bars that cross without a vertex inside, at the depth of their edges", () => {
    const along: Part = box([-5, -0.1, -0.1], [5, 0.1, 0.1]);
    const across: Part = box([-0.1, 0, -5], [0.1, 0.2, 5]);
    const { findings } = read([along, across], shifted([0, 0, 0], [0, 0, 0]));
    assert.equal(findings.length, 1);
    near(findings[0]!.depth, 0.1, 1e-12);
  });

  test("finds a body wholly within another one, and none in a hollow", () => {
    const within = read([BIG, box([0.4, 0.4, 0.4], [0.6, 0.6, 0.6])], shifted([0, 0, 0], [0, 0, 0]));
    assert.equal(within.findings.length, 1);
    near(within.findings[0]!.depth, 0.4, 1e-12);
    assert.equal(within.findings[0]!.cut, 0);

    // The inner wall is turned inward, so the room between holds nothing.
    const outer: Part = BIG;
    const inner: Part = box([0.2, 0.2, 0.2], [0.8, 0.8, 0.8]);
    const hollow: Part = {
      ...outer,
      positions: [...Array.from(outer.positions), ...Array.from(inner.positions)],
      indices: [
        ...Array.from(outer.indices),
        ...Array.from(inner.indices, (vertex: number): number => vertex + 8).reverse(),
      ],
    };
    const room = read([hollow, box([0.4, 0.4, 0.4], [0.6, 0.6, 0.6])], shifted([0, 0, 0], [0, 0, 0]));
    assert.deepEqual([room.findings, room.left], [[], []]);
  });

  test("measures an open sheet through a body by the smaller side of the cut", () => {
    const wide: Part = sheet([[-9, 0.8, -9], [-9, 0.8, 9], [9, 0.8, 9], [9, 0.8, -9]]);
    for (const parts of [[BIG, wide], [wide, BIG]]) {
      const { findings } = read(parts, shifted([0, 0, 0], [0, 0, 0]));
      assert.equal(findings.length, 1);
      near(findings[0]!.depth, 0.2, 1e-12);
      near(findings[0]!.cut!, 4, 1e-12);
    }
    for (const sunk of [0, TOLERANCE / 2]) {
      const rest = read([BIG, wide], shifted([0, 0, 0], [0, 0.2 - sunk, 0]));
      assert.deepEqual([rest.findings, rest.left], [[], []]);
    }
  });

  test("measures the same through a sheet, however it is divided", () => {
    for (const cells of [1, 7, 40]) {
      const positions: number[] = [];
      const indices: number[] = [];
      for (let i: number = 0; i <= cells; ++i)
        for (let j: number = 0; j <= cells; ++j) {
          positions.push(18 * (i / cells) - 9, 0.8, 18 * (j / cells) - 9);
          if (i === cells || j === cells) continue;
          const at: number = i * (cells + 1) + j;
          indices.push(at, at + 1, at + cells + 2, at, at + cells + 2, at + cells + 1);
        }
      const wide: Part = { positions, indices, closed: false, error: 0 };
      const { findings, left } = read([BIG, wide], shifted([0, 0, 0], [0.013, 0, 0.017]));
      assert.deepEqual([findings.length, left], [1, []], `${cells} cells`);
      near(findings[0]!.depth, 0.2, 1e-12);
      near(findings[0]!.cut!, 4, 1e-9);
    }
  });

  test("measures two sheets by how far the smaller side goes through", () => {
    const floor: Part = sheet([[-9, 0, -9], [-9, 0, 9], [9, 0, 9], [9, 0, -9]]);
    const upright: Part = sheet([[0, -0.3, 0], [0, -0.3, 1], [0, 1, 1], [0, 1, 0]]);
    const { findings } = read([floor, upright], shifted([0, 0, 0], [0, 0, 0]));
    assert.equal(findings.length, 1);
    near(findings[0]!.depth, 0.3, 1e-12);
    near(findings[0]!.cut!, 1, 1e-12);
  });

  test("tells only the way beyond where an edge of a sheet cuts off the edge of a body", () => {
    // The sheet lies slant over the upper edge of the body, at a distance from that edge.
    const slant = (distance: number): Part => {
      const middle: number = 1 - distance * Math.SQRT1_2;
      return sheet([
        [middle - 2, middle + 2, 0.2],
        [middle + 2, middle - 2, 0.2],
        [middle + 2, middle - 2, 0.8],
        [middle - 2, middle + 2, 0.8],
      ]);
    };
    const light = read([BIG, slant(TOLERANCE / 2)], shifted([0, 0, 0], [0, 0, 0]));
    assert.deepEqual([light.findings, light.left], [[], []]);
    const deep = read([BIG, slant(0.1)], shifted([0, 0, 0], [0, 0, 0]));
    assert.equal(deep.findings.length, 1);
    near(deep.findings[0]!.depth, 0.1 * Math.SQRT1_2, 1e-9);
  });

  test("is not misled by a corner of a body on the surface of the other", () => {
    // All corners of the inner body lie on the outer one, and its edges run through it.
    const four: Part = {
      positions: [0, 0, 0, 1, 1, 0, 1, 0, 1, 0, 1, 1],
      indices: [0, 1, 2, 0, 3, 1, 0, 2, 3, 1, 3, 2],
      closed: true,
      error: 0,
    };
    const flush = read([BIG, four], shifted([0, 0, 0], [0, 0, 0]));
    assert.deepEqual([flush.findings, flush.left], [[], []]);
    const chord: Part = { ...four, positions: [0, 0, 0, 1, 1, 1, 1, 0, 1, 0, 1, 1] };
    const deep = read([BIG, chord], shifted([0, 0, 0], [0, 0, 0]));
    assert.equal(deep.findings.length, 1);
    near(deep.findings[0]!.depth, 0.5, 1e-12);
  });

  test("admits a depth between the labels that an allowance names, as long as it is given", () => {
    const labels: number[] = [7, 8, 7, 8, 7, 8, 7, 8];
    const labelled: Part = { ...SMALL, labels };
    const session = prepare([BIG, labelled]);
    const places: Float64Array = shifted([0, 0, 0], [0.9, 0.25, 0.25]);
    const allow = (label: number, depth: number) => ({
      a: { part: 1, labels: [label] }, b: { part: 0 }, depth,
    });
    const ask = (...allowances: AutoMoviePhysicsSurfaceCrossing.IAllowance[]) =>
      session.read({ places, allowances, budget: PLENTY }).findings.map((finding) => [
        finding.permitted, finding.labelA, finding.labelB,
      ]);
    assert.deepEqual(ask(), [[false, null, 7]]);
    assert.deepEqual(ask(allow(7, 0.12)), [[true, null, 7]]);
    assert.deepEqual(ask(allow(7, 0.12), allow(7, 0.05)), [[false, null, 7]]);
    assert.deepEqual(ask(allow(8, 0.12)), [[false, null, 7]]);
    assert.deepEqual(ask(), [[false, null, 7]]);
  });

  test("matches fresh ordered findings after in-place moves, allowance edits and undo", () => {
    for (const count of [8, 16]) {
      const parts = Array.from({ length: count }, (_, i) => i === 0 ? BIG : SMALL);
      const session = prepare(parts);
      const places = shifted(...parts.map((_, i): Point =>
        i === 0 ? [0, 0, 0] : [(i + 1) * 0.45, 0.25, 0.25],
      ));
      const law = { a: { part: 0 }, b: { part: 1 }, depth: 0.12 };
      const query = { places, allowances: [law], budget: PLENTY };
      const check = (judged: number, permitted: boolean): void => {
        const actual = session.read(query);
        const fresh = prepare(parts).read(query);
        assert.deepEqual(actual.findings, fresh.findings);
        assert.deepEqual(actual.left, []);
        assert.deepEqual(actual.left, fresh.left);
        assert.equal(actual.findings[0]!.permitted, permitted);
        assert.equal(actual.coverage.pairs, fresh.coverage.pairs);
        assert.equal(actual.coverage.judged, judged);
        const replay = session.read(query);
        assert.deepEqual(replay.findings, fresh.findings);
        assert.deepEqual(replay.coverage, { pairs: fresh.coverage.pairs, judged: 0, tests: 0 });
      };
      check(count - 1, true);
      law.depth = 0.02;
      check(1, false);
      places[12 * 3 + 10] = 1;
      check(0, false);
      places[12 * 3 + 10] = 0.25;
      check(2, false);
      law.depth = 0.12;
      check(1, true);
    }
  });

  test("rechecks an allowance when its labels or depth change in place", () => {
    const session = prepare([BIG, { ...SMALL, labels: [7, 8, 7, 8, 7, 8, 7, 8] }]);
    const places = shifted([0, 0, 0], [0.9, 0.25, 0.25]);
    const row = { a: { part: 1, labels: [7] }, b: { part: 0 }, depth: 0.12 };
    const ask = () => session.read({ places, allowances: [row], budget: PLENTY });
    assert.equal(ask().findings[0]!.permitted, true);
    assert.equal(ask().coverage.judged, 0);
    row.a.labels[0] = 8;
    assert.equal(ask().findings[0]!.permitted, false);
    row.a.labels[0] = 7;
    row.depth = 0.05;
    assert.equal(ask().findings[0]!.permitted, false);
    row.depth = 0.12;
    assert.equal(ask().findings[0]!.permitted, true);
  });

  test("keeps the give of a pair, its exclusion and its group", () => {
    const places: Float64Array = shifted([0, 0, 0], [0.9, 0.25, 0.25]);
    const found = (parts: readonly Part[], more: Partial<AutoMoviePhysicsSurfaceCrossing.IProps>) =>
      read(parts, places, more).findings.map(({ permitted }): boolean => permitted);
    assert.deepEqual(found([BIG, SMALL], { gives: [{ a: 1, b: 0, depth: 0.11 }] }), [true]);
    assert.deepEqual(found([BIG, SMALL], { gives: [{ a: 1, b: 0, depth: 0.05 }] }), [false]);
    assert.deepEqual(found([BIG, SMALL], { exclusions: [[1, 0]] }), []);
    assert.deepEqual(found([{ ...BIG, group: 3 }, { ...SMALL, group: 3 }], {}), []);
    assert.deepEqual(found([{ ...BIG, group: 3 }, { ...SMALL, group: 4 }], {}), [false]);
  });

  test("leaves a pair open where the error of the vertices decides", () => {
    const rough: Part = { ...SMALL, error: TOLERANCE / 4 };
    const at = (depth: number) =>
      read([BIG, rough], shifted([0, 0, 0], [1 - depth, 0.25, 0.25]));
    assert.deepEqual(at(TOLERANCE * 1.1).left, [{ a: 0, b: 1, reason: "error" }]);
    assert.equal(at(TOLERANCE * 1.5).findings.length, 1);
    assert.deepEqual([at(TOLERANCE / 2).findings, at(TOLERANCE / 2).left], [[], []]);
  });

  test("judges a part in its new shape, stretched and mirrored", () => {
    const session = prepare([BIG, SMALL]);
    const places: Float64Array = shifted([0, 0, 0], [1.1, 0.25, 0.25]);
    assert.deepEqual(session.read({ places, budget: PLENTY }).findings, []);
    const wide: Part = box([-0.2, 0, 0], [0.5, 0.5, 0.5]);
    const bent = session.read({ places, bent: [{ part: 1, positions: wide.positions }], budget: PLENTY });
    near(bent.findings[0]!.depth, 0.1, 1e-12);
    // The mirror turns the long side away and the short one near.
    places[12] = -1;
    places[21] = 1.6;
    near(session.read({ places, budget: PLENTY }).findings.length, 0, 0);
    places[12] = -1.2;
    near(session.read({ places, budget: PLENTY }).findings.length, 0, 0);
    places[12] = -1.4;
    near(session.read({ places, budget: PLENTY }).findings[0]!.depth, 0.1, 1e-12);
  });

  test("judges a part that has become another surface, or none", () => {
    const session = prepare([BIG, SMALL]);
    const places: Float64Array = shifted([0, 0, 0], [0.9, 0.25, 0.25]);
    const ask = (by?: Part) =>
      session.read({
        places,
        budget: PLENTY,
        ...(by === undefined ? {} : { replaced: [{ part: 1, by: take(by) }] }),
      });
    near(ask().findings[0]!.depth, 0.1, 1e-12);
    const none = ask({ ...SMALL, positions: [], indices: [] });
    assert.deepEqual([none.findings, none.coverage.pairs], [[], 0]);
    near(ask(box([-0.3, 0, 0], [0.5, 0.5, 0.5])).findings[0]!.depth, 0.25, 1e-12);
    assert.equal(ask().coverage.judged, 0);
  });

  test("orders the pending pairs and penetrations of an ordered row after moves", () => {
    const xs = Array.from({ length: 32 }, (_, i) => 4 * Math.floor(i / 4) + [0, 0.375, 0.875, 1.625][i % 4]!);
    const session = prepare(xs.map(() => SMALL));
    for (const positions of [xs, [...xs].reverse(), xs]) {
      const places = shifted(...positions.map((x): Point => [x, 0, 0]));
      const pairs = positions.flatMap((x, a) => positions.flatMap((y, b) =>
        a < b && Math.abs(x - y) <= 0.5 ? [{ a, b }] : []));
      // Boxes that only touch share a layer of 0 metres, which decides their pair without a test.
      const deep = pairs.filter(({ a, b }) => Math.abs(positions[a]! - positions[b]!) < 0.5);
      const pending = session.read({ places, budget: 0 });
      assert.deepEqual(pending.left, deep.map(({ a, b }) => ({ a, b, reason: "budget" })));
      assert.deepEqual(pending.findings, []);
      assert.deepEqual(
        pending.coverage, { pairs: pairs.length, judged: pairs.length - deep.length, tests: 0 },
      );
      const full = session.read({ places, budget: PLENTY });
      assert.equal(full.coverage.pairs, pairs.length);
      assert.equal(full.coverage.judged, deep.length);
      assert.deepEqual(full.left, []);
      assert.deepEqual(full.findings.map(({ a, b }) => ({ a, b })), deep);
    }
  });

  test("judges only the pairs that a movement or a law touches", () => {
    const parts: Part[] = Array.from({ length: 60 }, (): Part => SMALL);
    const origins: Point[] = parts.map((_, i: number): Point => [0.45 * i, 0, 0]);
    const session = prepare(parts);
    const first = session.read({ places: shifted(...origins), budget: PLENTY });
    assert.equal(first.findings.length, 59);
    const rest = session.read({ places: shifted(...origins), budget: PLENTY });
    assert.deepEqual(rest.findings, first.findings);
    assert.deepEqual(rest.coverage, { pairs: 59, judged: 0, tests: 0 });
    origins[30] = [0.45 * 30, 0.1, 0];
    const moved = session.read({ places: shifted(...origins), budget: PLENTY });
    assert.equal(moved.coverage.judged, 2);
    origins[30] = [0.45 * 30, 9, 0];
    const gone = session.read({ places: shifted(...origins), budget: PLENTY });
    assert.deepEqual([gone.coverage.pairs, gone.coverage.judged, gone.findings.length], [57, 0, 57]);
  });

  test("proves a long body that rests a little sunk without walking along it", () => {
    const beam: Part = box([-50, 0, -0.1], [50, 0.2, 0.1]);
    const [floor, post]: readonly Part[] = [
      box([-100, -1, -100], [100, 0, 100]), box([60, 0.5, 60], [61, 5, 61]),
    ];
    // The post beside the beam makes the boxes of the two bodies share more than the tolerance.
    const ground: Part = {
      ...floor!,
      positions: [...Array.from(floor!.positions), ...Array.from(post!.positions)],
      indices: [...Array.from(floor!.indices), ...Array.from(post!.indices, (vertex) => vertex + 8)],
    };
    const { findings, left, coverage } = read(
      [beam, ground],
      shifted([0, -TOLERANCE / 2, 0], [0, 0, 0]),
    );
    assert.deepEqual([findings, left], [[], []]);
    assert.ok(coverage.tests < 200, `${coverage.tests} tests`);
  });

  test("tells the pairs that the budget did not reach and judges them later", () => {
    const session = prepare([BIG, SMALL]);
    const places: Float64Array = shifted([0, 0, 0], [0.9, 0.25, 0.25]);
    const short = session.read({ places, budget: 3 });
    assert.deepEqual([short.findings, short.left], [[], [{ a: 0, b: 1, reason: "budget" }]]);
    assert.equal(short.coverage.tests, 3);
    const full = session.read({ places, budget: PLENTY });
    assert.deepEqual([full.findings.length, full.left], [1, []]);
  });

  test("lets no pair wait for one that costs more than the budget", () => {
    // Two combs that lie in each other need far more tests than two boxes.
    const teeth: Part[] = Array.from({ length: 40 }, (_, i: number): Part =>
      box([i, 0, 0], [i + 0.5, 1, 1]),
    );
    const comb: Part = {
      closed: true,
      error: 0,
      positions: teeth.flatMap(({ positions }): number[] => Array.from(positions)),
      indices: teeth.flatMap(({ indices }, i: number): number[] =>
        Array.from(indices, (vertex: number): number => vertex + 8 * i),
      ),
    };
    const session = prepare([comb, comb, SMALL, SMALL, SMALL, SMALL]);
    const places: Float64Array = shifted(
      [0, 0, 0], [0.1, 0.1, 0.1], [0, 9, 0], [0.4, 9, 0], [0, 19, 0], [0.4, 19, 0],
    );
    const left = (): readonly (readonly [number, number])[] =>
      session.read({ places, budget: 400 }).left.map(({ a, b }) => [a, b] as const);
    assert.deepEqual(left(), [[0, 1], [2, 3], [4, 5]]);
    // The ring goes round once more for the pair that the dear one cut off.
    for (let i: number = 0; i < 4; ++i) left();
    assert.deepEqual(left(), [[0, 1]]);
    assert.deepEqual(session.read({ places, budget: PLENTY }).left, []);
  });

  test("leaves the pairs of a part whose places overflow open, and judges them once it is back", () => {
    const parts: Part[] = [BIG, SMALL, SMALL];
    const session = prepare(parts);
    const back: Float64Array = shifted([0, 0, 0], [0.9, 0.25, 0.25], [5, 0.25, 0.25]);
    const over: Float64Array = back.slice();
    // Its farther side would lie at 3.4e308 m, so nothing along x tells it from another part.
    over[0] = over[9] = 1.7e308;
    const lost = session.read({ places: over, budget: PLENTY });
    assert.deepEqual(lost.findings, []);
    assert.deepEqual(lost.left, [1, 2].map((b) => ({ a: 0, b, reason: "error" })));
    assert.deepEqual(lost.coverage, { pairs: 2, judged: 2, tests: 0 });
    const found = session.read({ places: back, budget: PLENTY });
    assert.deepEqual([found.findings.length, found.left], [1, []]);
    assert.deepEqual(found, read(parts, back));

    const [a, b] = [0, 1].map((i) => ({ surface: put(parts[i]!, over.subarray(12 * i, 12 * i + 12)) }));
    for (const [one, other] of [[a!, b!], [b!, a!]] as const)
      assert.deepEqual(
        AutoMoviePhysicsSurfaceCrossing.judge({
          a: one, b: other, tolerance: TOLERANCE, budget: PLENTY,
        }),
        { type: "open", tests: 0 },
      );
  });

  test("leaves a depth open that only rounding tells from the limit, and decides one beside it", () => {
    // The second piece makes the boxes of the two bodies share more than the tolerance.
    const block: Part = join(BIG, box([0, 0, 3], [1.9, 1, 4]));
    const dent: Part = box([0, 0, 0], [0.05, 0.05, 0.05]);
    const labels: number[] = Array.from({ length: 8 }, () => 7);
    // The rounding of the places is about 1e-14 m near the origin and 5e-12 m at 1000 m. That of
    // the search near faces of 1 m is about 1e-10 m.
    for (const [away, tiny] of [[0, 1e-15], [1000, 1e-12]] as const) {
      const at = (
        more: number, props: Partial<AutoMoviePhysicsSurfaceCrossing.IProps> = {},
        allowances: readonly AutoMoviePhysicsSurfaceCrossing.IAllowance[] = [],
      ) =>
        prepare([block, { ...dent, labels }], props).read({
          places: shifted([away, 0, 0], [away + 1 - (TOLERANCE + more), 0.25, 0.25]),
          allowances,
          budget: PLENTY,
        });
      for (const more of [-tiny, 0, tiny]) {
        const { findings, left } = at(more);
        assert.deepEqual([findings, left], [[], [{ a: 0, b: 1, reason: "error" }]], `${away} ${more}`);
        // An unlimited allowance leaves nothing for the errors to decide.
        for (
          const free of [
            at(more, { gives: [{ a: 0, b: 1, depth: Infinity }] }),
            at(more, {}, [{ a: { part: 0 }, b: { part: 1, labels: [7] }, depth: Infinity }]),
          ]
        ) {
          assert.deepEqual(free.left, []);
          assert.ok(free.findings.every(({ permitted }) => permitted));
        }
      }
      const less = at(-1e-8);
      assert.deepEqual([less.findings, less.left], [[], []]);
      const deeper = at(1e-8);
      assert.deepEqual([deeper.findings.length, deeper.left], [1, []]);
      near(deeper.findings[0]!.depth, TOLERANCE + 1e-8, 1e-9);
    }
  });

  test("does not divide an edge that runs along the limit, and finds a place beyond farther on it", () => {
    const budget: number = 1000;
    const still: Float64Array = shifted([0, 0, 0]);
    const judge = (bar: Part, floor: Part, tolerance: number) =>
      AutoMoviePhysicsSurfaceCrossing.judge({
        a: { surface: put(bar, still) }, b: { surface: put(floor, still) }, tolerance, budget,
      });
    // The lower edges lie as deep as the limit all along. Parts of 1/64 of the tolerance would be
    // 64 million for each metre. The post makes the boxes share more than the tolerance.
    for (const length of [1, 64]) {
      const floor: Part = join(
        box([-1, 0, -1], [length + 1, 1, 1e-6]), box([-3, 0, -1], [-2, 1, 1]),
      );
      const verdict = judge(box([0, 0.25, 0], [length, 0.75, 1]), floor, 1e-6);
      assert.equal(verdict.type, "open", `${length} m`);
    }
    // The middle and both ends of the edges lie at the limit, and a step beside them is deeper.
    const steps: Part = join(
      box([0, 0, -1], [4, 1, TOLERANCE]),
      box([4, 0, -1], [5, 1, TOLERANCE + 0.01]),
      box([5, 0, -1], [6, 1, TOLERANCE]),
    );
    const deep = judge(box([0.5, 0.25, 0], [5.5, 0.75, 1]), steps, TOLERANCE);
    if (deep.type !== "beyond") assert.fail(deep.type);
    near(deep.depth, TOLERANCE + 0.01, 1e-9);
    // The place is one of the edge and not of the step.
    assert.equal(deep.point[2], 0);
    assert.ok(deep.point[0] > 4 && deep.point[0] < 5);
  });

  test("spends on a moved part what its own pairs cost, however long the row is", () => {
    for (const count of [8, 16]) {
      const parts: Part[] = Array.from({ length: count }, (): Part => SMALL);
      const origins: Point[] = parts.map((_, i: number): Point => [0.375 * i, 0, 0]);
      const session = prepare(parts);
      assert.equal(session.read({ places: shifted(...origins), budget: PLENTY }).coverage.judged, count - 1);
      const middle: number = count / 2;
      origins[middle] = [0.375 * middle, 0.125, 0];
      const places: Float64Array = shifted(...origins);
      const costs: number[] = origins.slice(1).map((_, i: number): number =>
        AutoMoviePhysicsSurfaceCrossing.judge({
          a: { surface: put(SMALL, places.subarray(12 * i, 12 * i + 12)) },
          b: { surface: put(SMALL, places.subarray(12 * i + 12, 12 * i + 24)) },
          tolerance: TOLERANCE,
          budget: PLENTY,
        }).tests,
      );
      const moved = session.read({ places, budget: PLENTY });
      assert.equal(moved.coverage.judged, 2);
      assert.ok(moved.coverage.tests <= costs[middle - 1]! + costs[middle]!);
      // A session without memory pays for the whole row.
      const fresh = read(parts, places);
      assert.deepEqual(moved.findings, fresh.findings);
      assert.equal(fresh.coverage.judged, count - 1);
      assert.ok(fresh.coverage.tests > costs[middle - 1]! + costs[middle]!);
      assert.deepEqual(
        session.read({ places, budget: PLENTY }).coverage, { pairs: count - 1, judged: 0, tests: 0 },
      );
    }
  });

  test("keeps its labels and refuses a bend of the wrong length before it changes anything", () => {
    const labels: number[] = Array.from({ length: 8 }, () => 7);
    const session = prepare([BIG, { ...SMALL, labels }]);
    const places: Float64Array = shifted([0, 0, 0], [0.9, 0.25, 0.25]);
    const first = session.read({ places, budget: PLENTY });
    assert.equal(first.findings[0]!.labelB, 7);
    labels.fill(8);
    // The replacement in the same reading must not be taken over either.
    assert.throws(
      () =>
        session.read({
          places,
          replaced: [{ part: 1, by: take(box([-0.3, 0, 0], [0.5, 0.5, 0.5])) }],
          bent: [{ part: 1, positions: [0, 0, 0] }],
          budget: PLENTY,
        }),
      RangeError,
    );
    const rest = session.read({ places, budget: PLENTY });
    assert.deepEqual(rest.findings, first.findings);
    assert.deepEqual(rest.coverage, { pairs: 1, judged: 0, tests: 0 });
  });

  test("finds the partners again that another group hid", () => {
    const session = prepare([{ ...BIG, group: 3 }, SMALL]);
    const places: Float64Array = shifted([0, 0, 0], [0.9, 0.25, 0.25]);
    const ask = (group?: number) =>
      session.read({
        places,
        replaced: [{ part: 1, by: take(group === undefined ? SMALL : { ...SMALL, group }) }],
        budget: PLENTY,
      });
    const first = session.read({ places, budget: PLENTY });
    assert.equal(first.findings.length, 1);
    const hidden = ask(3);
    assert.deepEqual([hidden.findings, hidden.coverage.pairs], [[], 0]);
    for (const group of [4, undefined]) assert.deepEqual(ask(group).findings, first.findings);
  });

  test("judges and tells only the near pairs that are asked for", () => {
    for (const count of [8, 16]) {
      const parts: Part[] = Array.from({ length: count }, (): Part => SMALL);
      const places: Float64Array = shifted(...parts.map((_, i: number): Point => [0.375 * i, 0, 0]));
      const whole = read(parts, places);
      const near = whole.findings.map(({ a, b }) => [a, b]);
      assert.equal(near.length, count - 1);
      const session = prepare(parts);
      const look = (wanted: (a: number) => boolean): AutoMoviePhysicsSurfaceCrossing.ICoverage => {
        const asked: number[][] = [];
        const { findings, left, coverage } = session.read({
          places,
          budget: PLENTY,
          ask: ({ a, b }) => {
            asked.push([a, b]);
            return wanted(a) ? 0 : null;
          },
        });
        // Every near pair is asked once and in order, whether it has an answer or not.
        assert.deepEqual(asked, near);
        assert.deepEqual(findings, whole.findings.filter(({ a }) => wanted(a)));
        assert.deepEqual(left, []);
        assert.equal(coverage.pairs, count - 1);
        return coverage;
      };
      const some = look((a) => a % 4 === 0);
      assert.equal(some.judged, count / 4);
      const rest = look(() => true);
      assert.equal(rest.judged, count - 1 - count / 4);
      // A session that is not asked pays for all pairs, of which the first reading needed a few.
      assert.equal(some.tests + rest.tests, whole.coverage.tests);
      assert.ok(some.tests > 0 && rest.tests > some.tests);
      for (const wanted of [(a: number) => a % 4 === 0, () => false, () => true])
        assert.deepEqual(look(wanted), { pairs: count - 1, judged: 0, tests: 0 });
    }
  });

  test("tells of a pair that moved while it was passed over what a fresh session tells", () => {
    const parts: Part[] = [BIG, SMALL, SMALL];
    const session = prepare(parts);
    const ask = (wanted: boolean, x: number, budget: number = PLENTY) =>
      session.read({
        places: shifted([0, 0, 0], [x, 0.25, 0.25], [5, 0, 0]), budget, ask: () => (wanted ? 0 : null),
      });
    const fresh = (x: number) => read(parts, shifted([0, 0, 0], [x, 0.25, 0.25], [5, 0, 0])).findings;
    assert.deepEqual(ask(true, 0.9).findings, fresh(0.9));
    for (const x of [0.8, 0.9]) {
      const passed = ask(false, x);
      assert.deepEqual([passed.findings, passed.left, passed.coverage.judged], [[], [], 0]);
      // Without a budget a pair is left only where it is asked for.
      assert.deepEqual(ask(false, x, 0).left, []);
      assert.deepEqual(ask(true, x, 0).left, [{ a: 0, b: 1, reason: "budget" }]);
      const again = ask(true, x);
      assert.equal(again.coverage.judged, 1);
      assert.deepEqual(again.findings, fresh(x));
    }
    assert.deepEqual(ask(true, 2).findings, []);
    assert.deepEqual(ask(true, 0.9).findings, fresh(0.9));
  });

  test("admits at each moment what is told of a pair, as a session with that give does", () => {
    const places: Float64Array = shifted([0, 0, 0], [0.9, 0.25, 0.25]);
    const parts: Part[] = [BIG, SMALL];
    for (const listed of [0, 0.07]) {
      const gives = [{ a: 0, b: 1, depth: listed }];
      const session = prepare(parts, { gives });
      const look = (depth: number | null | undefined) =>
        session.read({
          places, budget: PLENTY, ...(depth === undefined ? {} : { ask: (): number | null => depth }),
        });
      for (const depth of [0.11, 0.05, 0, 0.11]) {
        const expected = read(parts, places, { gives: [{ a: 0, b: 1, depth: Math.max(depth, listed) }] });
        assert.equal(expected.findings[0]!.permitted, depth === 0.11);
        assert.deepEqual(look(depth).findings, expected.findings);
        // The same depth again costs nothing, also after the pair was passed over.
        assert.deepEqual(look(null).findings, []);
        const kept = look(depth);
        assert.deepEqual(kept.findings, expected.findings);
        assert.deepEqual(kept.coverage, { pairs: 1, judged: 0, tests: 0 });
      }
      // A reading that does not ask has the gives of the session alone.
      assert.deepEqual(look(undefined).findings, read(parts, places, { gives }).findings);
    }
  });

  test("lends each near pair its surfaces where they stand, posed once for all queries", () => {
    let reads: number = 0;
    const positions: number[] = new Proxy(Array.from(BIG.positions), {
      get(target, key) {
        if (typeof key === "string" && /^\d+$/.test(key)) ++reads;
        return Reflect.get(target, key);
      },
    });
    const session = prepare([{ ...BIG, positions }, SMALL]);
    const query = { tolerance: TOLERANCE, budget: PLENTY };
    /** Judge the pair by itself with the lent surfaces, and compare it with new ones. */
    const look = (
      x: number,
      make: (frame: Float64Array) => AutoMoviePhysicsSurfaceCrossing.ISurface,
      more: Partial<AutoMoviePhysicsSurfaceCrossing.IReading> = {},
    ): void => {
      const places: Float64Array = shifted([0, 0, 0], [x, 0.25, 0.25]);
      let asked: number = 0;
      const { findings } = session.read({
        ...more,
        places,
        budget: PLENTY,
        ask: ({ surfaceA, surfaceB }) => {
          ++asked;
          const [one, other] = [put(BIG, places.subarray(0, 12)), make(places.subarray(12))];
          const verdict = AutoMoviePhysicsSurfaceCrossing.judge({
            ...query, a: { surface: surfaceA }, b: { surface: surfaceB },
          });
          assert.equal(verdict.type, "beyond");
          assert.deepEqual(
            verdict,
            AutoMoviePhysicsSurfaceCrossing.judge({ ...query, a: { surface: one }, b: { surface: other } }),
          );
          return 0;
        },
      });
      assert.equal(asked, 1);
      assert.equal(findings.length, 1);
    };
    look(0.9, (frame) => put(SMALL, frame));
    const once: number = reads;
    look(0.8, (frame) => put(SMALL, frame));
    const { positions: wide }: Part = box([0, 0, 0], [0.5, 0.5, 0.625]);
    look(0.8, (frame) => AutoMoviePhysicsSurfaceCrossing.place({
      shape: AutoMoviePhysicsSurfaceCrossing.prepareShape(SMALL), frame, positions: wide,
    }), { bent: [{ part: 1, positions: wide }] });
    const long: Part = quarter(box([-0.25, 0, 0], [0.5, 0.5, 0.5]));
    look(0.8, (frame) => put(long, frame), { replaced: [{ part: 1, by: take(long) }] });
    // The part that rests was read when the first pair came near, and never again.
    assert.ok(once > 0);
    assert.equal(reads, once);
  });
});

describe("AutoMoviePhysicsSurfaceCrossing of bodies that lie flush", () => {
  /** A bar along x whose section is one half of the unit square, below its diagonal or above it. */
  const bar = (from: number, to: number, half: "below" | "above", shift: number = 0): Part => {
    const section: readonly (readonly [number, number])[] =
      half === "below" ? [[0, 0], [1, 0], [0, 1]] : [[1, 1], [0, 1], [1, 0]];
    return {
      positions: [from, to].flatMap((x) => section.flatMap(([y, z]) => [x, y + shift, z + shift])),
      indices: [0, 2, 1, 3, 4, 5, 0, 1, 4, 0, 4, 3, 1, 2, 5, 1, 5, 4, 2, 0, 3, 2, 3, 5],
      closed: true,
      error: 0,
    };
  };
  /** Metres from a point to the nearest plane of a convex body, negative outside of it. */
  const depthIn = ({ positions, indices }: Part, point: Point): number => {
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
  };

  test("measures no depth where no edge goes in, although the bodies fill the same room", () => {
    const four: Part = {
      positions: [0, 0, 0, 1, 1, 0, 1, 0, 1, 0, 1, 1],
      indices: [0, 1, 2, 0, 3, 1, 0, 2, 3, 1, 3, 2],
      closed: true,
      error: 0,
    };
    const long: Part = bar(0, 2, "below");
    for (const [one, other, point, room] of [
      [BIG, BIG, [0.5, 0.5, 0.5], 0.5],
      [long, long, [1, 0.25, 0.25], 0.25],
      // Each bar ends within the other one, and the edges of that end lie on its sides.
      [long, bar(1, 3, "below"), [1.5, 0.25, 0.25], 0.25],
      // The edges of the inner body are diagonals of the sides of the outer one.
      [BIG, four, [0.5, 0.5, 0.5], 0.28],
    ] as const) {
      // The planes tell a common ball about this point, so the bodies do share room.
      assert.ok(depthIn(one, point) >= room && depthIn(other, point) >= room);
      expectVerdict(one, other, "clear");
      // Nothing proves that they are apart either.
      const frame: Float64Array = shifted([0, 0, 0]);
      assert.equal(AutoMoviePhysicsSurfaceGap.prove({ a: put(one, frame), b: put(other, frame) }), null);
    }
  });

  test("tells the depth as soon as an edge goes in, and shrinks to none where two bodies become equal", () => {
    // Equal boxes that stand beside each other by half have the diagonal of an end in the other one.
    expectVerdict(BIG, box([0.5, 0, 0], [1.5, 1, 1]), "beyond", 0.5);
    const within = (margin: number): Part =>
      box([margin, margin, margin], [1 - margin, 1 - margin, 1 - margin]);
    expectVerdict(BIG, within(0.01), "beyond", 0.01);
    expectVerdict(BIG, within(TOLERANCE / 2), "clear");
  });

  test("clears bodies that touch along a whole face, and tells them once they sink into each other", () => {
    const below: Part = bar(0, 2, "below");
    // The plane of the diagonal lies between both halves of one box, so their boxes tell nothing.
    expectVerdict(below, bar(0, 2, "above"), "clear");
    expectVerdict(below, bar(2, 4, "below"), "clear");
    const sunk = (depth: number): Part => bar(0, 2, "above", -depth * Math.SQRT1_2);
    expectVerdict(below, sunk(TOLERANCE / 2), "clear");
    expectVerdict(below, sunk(2 * TOLERANCE), "beyond", 2 * TOLERANCE);
  });
});

describe("AutoMoviePhysicsSurfaceCrossing with open surfaces", () => {
  function direction(one: Part, other: Part): ICrossingDirection {
    const pose = (part: Part) => poseCrossingPart(placeCrossingShape({
      shape: AutoMoviePhysicsSurfaceCrossing.prepareShape(part), frame: shifted([0, 0, 0]),
    }).slot);
    const mover = pose(one);
    const holder = pose(other);
    const budget = { left: PLENTY };
    const crossed = findCrossedEdges(mover, holder, budget)!.edges[0];
    return {
      mover, holder, budget, crossed, labels: null, heldLabels: null, swapped: false,
      regions: listCrossingRegions(mover, crossed),
      law: prepareCrossingLaw(0, []),
      record: {
        error: upperSum(mover.rounding, holder.rounding), tolerance: TOLERANCE,
        open: false, worst: null, admitted: null,
      },
    };
  }

  const judge = AutoMoviePhysicsSurfaceCrossing.judge;
  const floor = (height: number = 0): Part =>
    sheet([[-9, height, -9], [-9, height, 9], [9, height, 9], [9, height, -9]]);
  /** An upright sheet in the plane of y and z. Its bottom corners come first. */
  const wall = (low: number, high: number): Part =>
    sheet([[0, low, 0.25], [0, low, 1.25], [0, high, 1.25], [0, high, 0.25]]);

  test("bounds the cut in each direction when a sheet lies on the top of a box", () => {
    const top = floor(1);
    const along = direction(top, BIG);
    assert.ok(measureInsideDepth(along));
    assert.equal(along.record.open, false);
    const touches = findCrossingTouches(along)!;
    assert.deepEqual([touches.touching.size, touches.passing.size], [0, 0]);
    const slit = measureCrossedSides(along, prepareCrossingWalk(along), true)!;
    assert.equal(slit.beyond, false);
    const across = direction(BIG, top);
    const contact = findCrossingTouches(across)!;
    assert.deepEqual([contact.touching.size, contact.passing.size], [4, 0]);
    const sides = judgeUnsteadySides(across, contact, prepareCrossingWalk(across))!;
    assert.equal(sides.beyond, false);
  });

  test("counts one entry at a shared corner and charges the inside search to the budget", () => {
    // The way into the centre and back out meets the box at (0,0,0) and (1,0,0).
    const triangle: Part = {
      positions: [-1, -1, -1, 0.5, 0.5, 0.5, 2, -1, -1],
      indices: [0, 1, 2], closed: false, error: 0,
    };
    const { mover, holder, crossed, budget } = direction(triangle, BIG);
    assert.equal(crossed.size, 2);
    for (const [edge, hit] of crossed) {
      assert.ok(hit.shares.length >= 3);
      assert.equal(hit.turns, mover.edges[2 * edge] === 0 ? -1 : 1);
    }
    const spent = PLENTY - budget.left;
    // The same triangles without a declared inside need no winding. The closed case
    // spends one extra test at their common inner vertex and none at the outer ends.
    const open = direction(triangle, { ...BIG, closed: false });
    assert.equal(spent, PLENTY - open.budget.left + 1);
    assert.equal(findCrossedEdges(mover, holder, { left: spent - 1 }), null);
    assert.deepEqual(findCrossedEdges(mover, holder, { left: spent })!.edges[0], crossed);
  });

  test("leaves a body open where the rim of a sheet runs through its edges, and decides beside them", () => {
    // The sheet overhangs the slab by 0.5 mm along z, so where it ends in the slab no place of the cut
    // lies farther than 1.5 mm from a rim. Where it reaches past x = 1, it halves the slab.
    const slab: Part = box([0, 0, 0], [1, 1, 0.002]);
    const cut = (beyond: number): Part =>
      sheet([
        [-0.5, 0.5, -0.0005], [-0.5, 0.5, 0.0025],
        [1 + beyond, 0.5, 0.0025], [1 + beyond, 0.5, -0.0005],
      ]);
    for (const offset of [0, 1e-9, -1e-9]) {
      const across = direction(slab, cut(offset));
      const contact = findCrossingTouches(across)!;
      assert.equal(contact.touching.size, 0);
      assert.equal(contact.passing.size, offset === 0 ? 3 : 0, `rim offset ${offset} m`);
    }
    expectVerdict(slab, cut(0), "open");
    expectVerdict(slab, cut(1e-9), "beyond", 0.5);
    expectVerdict(slab, cut(-1e-9), "clear");
  });

  test("tells the way through a floor of a wall that has a row of vertices in it", () => {
    const rows: Part = {
      positions: [-0.3, 0, 1].flatMap((y) => [0, y, 0.25, 0, y, 1.25]),
      indices: [0, 1, 3, 0, 3, 2, 2, 3, 5, 2, 5, 4],
      closed: false,
      error: 0,
    };
    expectVerdict(floor(), rows, "beyond", 0.3);
  });

  test("clears a wall that stands on the rim of a floor, and a box on a sheet of its own size", () => {
    expectVerdict(
      sheet([[-1, 0, -1], [-1, 0, 1], [1, 0, 1], [1, 0, -1]]),
      sheet([[1, 0, -0.5], [1, 0, 0.5], [1, 1, 0.5], [1, 1, -0.5]]),
      "clear",
    );
    expectVerdict(BIG, sheet([[0, 0, 0], [0, 0, 1], [1, 0, 1], [1, 0, 0]]), "clear");
  });

  test("frees a slit past the rim of the other sheet, at half and at twice the tolerance", () => {
    // Each sheet reaches over the rim of the other one by the same way, and its nearer end is 1 m off.
    for (const [over, type] of [[TOLERANCE / 2, "clear"], [2 * TOLERANCE, "beyond"]] as const)
      expectVerdict(
        sheet([[-1, 0, -1], [-1, 0, 1], [0, 0, 1], [0, 0, -1]]),
        sheet([[-over, -1, 0], [-over, 2, 0], [3, 2, 0], [3, -1, 0]]),
        type,
        over,
      );
  });

  test("decides equally deep places only where all of their allowances agree", () => {
    const frame: Float64Array = shifted([0, 0, 0]);
    const cases: readonly (readonly [allowances: readonly number[], type: string])[] = [
      [[0.5, 0.1], "open"], [[0.5, 0.4], "admitted"], [[0.1, 0.05], "beyond"], [[], "beyond"],
    ];
    // The last two sheets reach 0.3 m past the rim of each other. The way of the first one is told at
    // its rim, with a label of its corners, and that of the second one near the middle of the first.
    const fan: Part = {
      positions: [-1, 0, -1, -1, 0, 1, 0, 0, 1, 0, 0, -1, -0.5, 0, 0.1],
      indices: [0, 1, 4, 1, 2, 4, 2, 3, 4, 3, 0, 4],
      closed: false,
      error: 0,
    };
    const upright: Part = sheet([[-0.3, -1, 0], [-0.3, 2, 0], [3, 2, 0], [3, -1, 0]]);
    // Before that two sides reach 0.3 m each, and then two corners of one side do.
    for (
      const [part, labels, against] of [
        [wall(-0.3, 0.3), [2, 2, 1, 1], floor()],
        [wall(-0.3, 1), [1, 2, 0, 0], floor()],
        [fan, [1, 1, 1, 1, 2], upright],
      ] as const
    )
      for (const surface of [put(part, frame), put(turned(part), frame)])
        for (const [allowances, type] of cases) {
          const verdict = judge({
            a: { surface, labels },
            b: { surface: put(against, frame) },
            allowances: allowances.map((depth, i) => ({ a: [i + 1], depth })),
            tolerance: TOLERANCE,
            budget: PLENTY,
          });
          assert.equal(verdict.type, type, allowances.join());
          if (verdict.type === "admitted" || verdict.type === "beyond")
            near(verdict.depth, 0.3, 1e-12);
        }
  });

  test("leaves a cut open that runs on the border of the region that is asked", () => {
    // The lower half of the wall is asked. It ends 1 m above its bottom.
    const upright = { surface: put(wall(-1, 1), shifted([0, 0, 0])), labels: [2, 2, 1, 1], only: [2] };
    for (const [height, type] of [[0, "open"], [-0.1, "beyond"], [0.1, "clear"]] as const) {
      const level = { surface: put(floor(height), shifted([0, 0, 0])) };
      for (const [a, b] of [[upright, level], [level, upright]] as const) {
        const verdict = judge({ a, b, tolerance: TOLERANCE, budget: PLENTY });
        assert.equal(verdict.type, type, `${height} m`);
        if (verdict.type === "beyond") near(verdict.depth, 0.9, 1e-12);
      }
    }
  });

  test("spends as much on a sheet through a body as its cells near the body cost", () => {
    for (const cells of [4, 8]) {
      const positions: number[] = [];
      const indices: number[] = [];
      for (let i: number = 0; i <= cells; ++i)
        for (let j: number = 0; j <= cells; ++j) {
          positions.push(3 * i, 0.8, 3 * j);
          if (i === cells || j === cells) continue;
          const at: number = i * (cells + 1) + j;
          indices.push(at, at + 1, at + cells + 2, at, at + cells + 2, at + cells + 1);
        }
      // One triangle holds the whole cut, so the boxes of few pairs meet.
      const verdict = judge({
        a: { surface: put(BIG, shifted([1.6, 0, 0.2])) },
        b: { surface: put({ positions, indices, closed: false, error: 0 }, shifted([0, 0, 0])) },
        tolerance: TOLERANCE,
        budget: PLENTY,
      });
      assert.ok(verdict.type === "beyond");
      near(verdict.depth, 0.2, 1e-12);
      near(verdict.cut!, 4, 1e-9);
      const all: number = (indices.length / 3) * (BIG.indices.length / 3);
      assert.ok(verdict.tests <= 200 && 200 < all, `${verdict.tests} of ${all} tests`);
    }
  });

  test("ends with every budget that is too small, and tells the same with enough again", () => {
    const over: number = 2 * TOLERANCE;
    const pair = {
      a: { surface: put(sheet([[-1, 0, -1], [-1, 0, 1], [0, 0, 1], [0, 0, -1]]), shifted([0, 0, 0])) },
      b: {
        surface: put(
          sheet([[-over, -1, 0], [-over, 2, 0], [3, 2, 0], [3, -1, 0]]), shifted([0, 0, 0]),
        ),
      },
      tolerance: TOLERANCE,
    };
    const whole = judge({ ...pair, budget: Infinity });
    assert.equal(whole.type, "beyond");
    for (let budget: number = 0; budget < whole.tests; ++budget)
      assert.deepEqual(judge({ ...pair, budget }), { type: "budget", tests: budget });
    assert.deepEqual(judge({ ...pair, budget: whole.tests }), whole);
  });
});

describe("AutoMoviePhysicsSurfaceCrossing.judge", () => {
  const judge = AutoMoviePhysicsSurfaceCrossing.judge;
  function place(part: Part, origin: Point): AutoMoviePhysicsSurfaceCrossing.ISurface {
    return AutoMoviePhysicsSurfaceCrossing.place({
      shape: AutoMoviePhysicsSurfaceCrossing.prepareShape(part),
      frame: shifted(origin),
    });
  }

  test("judges changing labels without copying or relabelling posed surfaces", () => {
    const a = placeCrossingShape({
      shape: AutoMoviePhysicsSurfaceCrossing.prepareShape(BIG), frame: shifted([0, 0, 0]),
    });
    const b = placeCrossingShape({
      shape: AutoMoviePhysicsSurfaceCrossing.prepareShape(SMALL), frame: shifted([0.9, 0.25, 0.25]),
    });
    let copies = 0;
    for (const surface of [a, b])
      surface.slot.part = new Proxy(poseCrossingPart(surface.slot), {
        ownKeys(target) {
          ++copies;
          return Reflect.ownKeys(target);
        },
      });
    const query = { tolerance: TOLERANCE, budget: PLENTY };
    const left = new Uint8Array(8).fill(3);
    const right = new Uint8Array(8);
    for (const count of [8, 16]) {
      for (let i = 0; i < count; ++i) {
        right.fill(7 + i % 2);
        const answer = judge({
          ...query,
          a: { surface: a, labels: left }, b: { surface: b, labels: right },
          allowances: [{ a: [3], b: [7], depth: 0.12 }],
        });
        assert.ok(answer.type === "admitted" || answer.type === "beyond");
        assert.equal(answer.type, i % 2 === 0 ? "admitted" : "beyond");
        assert.deepEqual([answer.labelA, answer.labelB], [3, right[0]]);
      }
      const plain = judge({ ...query, a: { surface: a }, b: { surface: b } });
      assert.ok(plain.type === "beyond");
      assert.deepEqual([plain.labelA, plain.labelB], [null, null]);
      assert.equal(copies, 0);
    }
  });

  test("poses shared vertices only once while partners move away and return", () => {
    let reads = 0;
    const positions = new Proxy(Array.from(BIG.positions), {
      get(target, key) {
        if (typeof key === "string" && /^\d+$/.test(key)) ++reads;
        return Reflect.get(target, key);
      },
    });
    const origin: Point = [0, 0, 0];
    const fixed = placeCrossingShape({
      shape: AutoMoviePhysicsSurfaceCrossing.prepareShape(BIG), frame: shifted(origin), positions,
    });
    // Placement snapshots the caller's bend. Posing reads only that snapshot.
    assert.equal(reads, positions.length);
    let posed = 0;
    fixed.slot.local = new Proxy(fixed.slot.local, {
      get(target, key) {
        if (typeof key === "string" && /^\d+$/.test(key)) ++posed;
        return Reflect.get(target, key);
      },
    });
    for (const x of [0.9, 2, 0.8, 0.9]) {
      const partner: Point = [x, 0.25, 0.25];
      const query = (surface: AutoMoviePhysicsSurfaceCrossing.ISurface) => judge({
        a: { surface }, b: { surface: place(SMALL, partner) }, tolerance: TOLERANCE, budget: PLENTY,
      });
      const found = query(fixed);
      assert.deepEqual(found, query(place(BIG, origin)));
      assert.equal(found.type, x === 2 ? "clear" : "beyond");
      assert.equal(reads, positions.length);
      assert.equal(posed, positions.length);
    }
  });

  test("answers a pair as a session does", () => {
    const places: readonly Point[] = [[0, 0, 0], [0.9, 0.25, 0.25]];
    const { findings, coverage } = read([BIG, SMALL], shifted(...places));
    const { a, b, permitted, ...finding } = findings[0]!;
    assert.deepEqual([a, b, permitted], [0, 1, false]);
    const pair = {
      a: { surface: place(BIG, places[0]!) },
      b: { surface: place(SMALL, places[1]!) },
      tolerance: TOLERANCE,
    };
    assert.deepEqual(judge({ ...pair, budget: Infinity }), {
      type: "beyond", tests: coverage.tests, ...finding,
    });
    assert.equal(judge({ ...pair, budget: coverage.tests }).type, "beyond");
    assert.deepEqual(judge({ ...pair, budget: coverage.tests - 1 }), {
      type: "budget", tests: coverage.tests - 1,
    });
    assert.equal(judge({ ...pair, give: 0.11, budget: Infinity }).type, "admitted");
    const away = { ...pair, b: { surface: place(SMALL, [3, 0, 0]) } };
    assert.deepEqual(judge({ ...away, budget: 0 }), { type: "clear", tests: 0 });
  });

  test("clears two bodies that touch along a face without a test, and tells a pair that sinks deeper", () => {
    const tolerance: number = 0.00001;
    const crate = AutoMoviePhysicsSurfaceCrossing.prepareShape(BIG);
    const fine = AutoMoviePhysicsSurfaceCrossing.prepareShape(quarter(quarter(quarter(BIG))));
    const lid = AutoMoviePhysicsSurfaceCrossing.prepareShape({
      ...BIG, closed: false, indices: Array.from(BIG.indices).slice(6),
    });
    for (const turn of [0, 0.3])
      for (const away of [0, 1000]) {
        const [c, s]: readonly number[] = [Math.cos(turn), Math.sin(turn)];
        const ask = (depth: number, upper: typeof crate, lower: typeof crate = crate) => {
          // The upper one slides along the slope, so no corner meets another.
          const [x, y]: readonly number[] = [0.3, 1 - depth];
          const at = (shape: typeof crate, origin: Point) => ({
            surface: AutoMoviePhysicsSurfaceCrossing.place({
              shape, frame: [c!, s!, 0, -s!, c!, 0, 0, 0, 1, ...origin],
            }),
          });
          return judge({
            a: at(lower, [away, 0, 0]),
            b: at(upper, [away + c! * x! - s! * y!, s! * x! + c! * y!, 0.2]),
            tolerance,
            budget: PLENTY,
          });
        };
        for (const depth of [-tolerance, 0, tolerance / 2])
          assert.deepEqual(ask(depth, crate), { type: "clear", tests: 0 });
        const deep = ask(2 * tolerance, crate);
        assert.ok(deep.type === "beyond" && deep.tests > 0);
        near(deep.depth, 2 * tolerance, 1e-12 * Math.max(1, away));
        // However many triangles touch, none of them is asked.
        assert.deepEqual(ask(tolerance / 2, fine, fine), { type: "clear", tests: 0 });
        const cut = ask(2 * tolerance, fine, fine);
        assert.ok(cut.type === "beyond" && cut.tests > 0);
        // A sheet has no inside, so the boxes tell nothing about it.
        const open = ask(tolerance / 2, lid);
        assert.ok(open.type === "clear" && open.tests > 0);
        assert.deepEqual(ask(-tolerance, lid), { type: "clear", tests: 0 });
      }
  });

  /** A closed ground of cells along x, 2 m wide and with these heights at their borders. */
  function terrain(heights: readonly number[], step: number): Part {
    const cells: number = heights.length - 1;
    const cell = (i: number): number[] => {
      const [t, s, b, d]: readonly number[] = [4 * i, 4 * i + 1, 4 * i + 2, 4 * i + 3];
      const [u, v, e, f]: readonly number[] = [t! + 4, s! + 4, b! + 4, d! + 4];
      return [
        t!, s!, v!, t!, v!, u!, b!, f!, d!, b!, e!, f!, s!, d!, f!, s!, f!, v!, t!, e!, b!, t!, u!, e!,
      ];
    };
    const end: number = 4 * cells;
    return {
      positions: heights.flatMap((height: number, i: number): number[] => [
        i * step, height, -1, i * step, height, 1, i * step, -5, -1, i * step, -5, 1,
      ]),
      indices: [
        ...Array.from({ length: cells }, (_, i: number): number[] => cell(i)).flat(),
        0, 2, 3, 0, 3, 1, end, end + 3, end + 2, end, end + 1, end + 3,
      ],
      closed: true,
      error: 0,
    };
  }

  test("proves a long edge near a finely divided surface with a search for each cell, at any tolerance", () => {
    // A post at the end makes the boxes share more than the tolerance.
    const ground = place(terrain([...Array.from({ length: 41 }, () => 0), 1], 0.25), [0, 0, 0]);
    const tests = (tolerance: number, low: number): number => {
      const verdict = judge({
        a: { surface: place(box([0.1, 0, -0.1], [9.9, 0.5, 0.1]), [0, -low, 0]) },
        b: { surface: ground },
        tolerance,
        budget: PLENTY,
      });
      assert.equal(verdict.type, low > tolerance ? "beyond" : "clear");
      return verdict.tests;
    };
    const coarse: number = tests(1e-2, 0.5e-2);
    // The pairs of near triangles are counted as well: both sides of the bar cross every cell.
    assert.ok(coarse < 30 * 41, `${coarse} tests`);
    for (const tolerance of [1e-3, 1e-5, 1e-7]) {
      const fine: number = tests(tolerance, tolerance / 2);
      assert.ok(fine <= coarse + 41, `${fine} tests at ${tolerance}, ${coarse} at 0.01`);
      tests(tolerance, 2 * tolerance);
    }
  });

  test("finds the depth along an edge as the distance from the ground tells it", () => {
    const tolerance: number = 0.01;
    const step: number = 0.25;
    let seed: number = 1;
    const random = (): number => (seed = (seed * 48271) % 2147483647) / 2147483647;
    const told: Record<string, number> = { clear: 0, beyond: 0 };
    for (let round: number = 0; round < 60; ++round) {
      // Mostly level, with a few hills that differ in height.
      const heights: number[] = Array.from({ length: 41 }, (): number =>
        random() < 0.97 ? 0 : 0.02 * random(),
      );
      const low: number = 0.008 * random();
      /** From a place at the height of the edge to the ground, in the plane of the blade. */
      const depthAt = (x: number): number => {
        const cell: number = Math.min(39, Math.floor(x / step));
        const surface: number =
          heights[cell]! + (heights[cell + 1]! - heights[cell]!) * (x / step - cell);
        if (surface <= -low) return 0;
        let nearest: number = Infinity;
        for (let i: number = 0; i < 40; ++i) {
          const [dx, dy]: readonly number[] = [step, heights[i + 1]! - heights[i]!];
          const [px, py]: readonly number[] = [x - i * step, -low - heights[i]!];
          const share: number = Math.min(
            1, Math.max(0, (px! * dx! + py! * dy!) / (dx! * dx! + dy! * dy!)),
          );
          const [ox, oy]: readonly number[] = [px! - share * dx!, py! - share * dy!];
          nearest = Math.min(nearest, Math.sqrt(ox! * ox! + oy! * oy!));
        }
        return nearest;
      };
      let deepest: number = 0;
      for (let i: number = 0; i <= 4_000; ++i)
        deepest = Math.max(deepest, depthAt(0.1 + (9.8 * i) / 4_000));
      // The samples miss half of their distance at most. The blade is too thin for the ground.
      if (Math.abs(deepest - tolerance) < 0.00125) continue;
      const verdict = judge({
        a: { surface: place(box([0.1, 0, -0.009], [9.9, 0.5, 0.009]), [0, -low, 0]) },
        b: { surface: place(terrain(heights, step), [0, 0, 0]) },
        tolerance,
        budget: PLENTY,
      });
      assert.equal(verdict.type, deepest > tolerance ? "beyond" : "clear", `round ${round}`);
      if (verdict.type === "beyond")
        assert.ok(verdict.depth > tolerance && verdict.depth <= deepest + 0.00125);
      ++told[verdict.type]!;
    }
    assert.ok(told["clear"]! >= 15 && told["beyond"]! >= 15, JSON.stringify(told));
  });

  test("works on the triangles of a shape once for all of its places", () => {
    let reads: number = 0;
    const indices: ArrayLike<number> = new Proxy(Array.from(SMALL.indices), {
      get: (target: number[], key: string | symbol): unknown => {
        ++reads;
        return Reflect.get(target, key);
      },
    });
    const shape = AutoMoviePhysicsSurfaceCrossing.prepareShape({ ...SMALL, indices });
    const row = Array.from({ length: 30 }, (_, i: number) =>
      AutoMoviePhysicsSurfaceCrossing.place({ shape, frame: shifted([0.45 * i, 0, 0]) }),
    );
    const read = (i: number): string =>
      judge({ a: { surface: row[i]! }, b: { surface: row[i + 1]! }, tolerance: TOLERANCE, budget: PLENTY }).type;
    assert.equal(read(0), "beyond");
    const first: number = reads;
    for (let i: number = 1; i < 29; ++i) assert.equal(read(i), "beyond");
    // Every pair asks how many triangles there are, and none reads them again.
    assert.ok(reads - first < 30 * 4, `${reads - first} reads`);
  });

  test("judges a bent surface by the places it is given", () => {
    const bent = AutoMoviePhysicsSurfaceCrossing.place({
      shape: AutoMoviePhysicsSurfaceCrossing.prepareShape(SMALL),
      frame: shifted([1.1, 0.25, 0.25]),
      positions: box([-0.2, 0, 0], [0.5, 0.5, 0.5]).positions,
    });
    const verdict = judge({
      a: { surface: place(BIG, [0, 0, 0]) }, b: { surface: bent }, tolerance: TOLERANCE, budget: PLENTY,
    });
    assert.ok(verdict.type === "beyond");
    near(verdict.depth, 0.1, 1e-12);
  });

  test("keeps the frame and the bent places it was given when the caller uses the buffers again", () => {
    const frame: Float64Array = shifted([1.1, 0.25, 0.25]);
    const positions: number[] = Array.from(box([-0.2, 0, 0], [0.5, 0.5, 0.5]).positions);
    const bent = AutoMoviePhysicsSurfaceCrossing.place({
      shape: AutoMoviePhysicsSurfaceCrossing.prepareShape(SMALL), frame, positions,
    });
    frame.fill(0);
    positions.fill(9);
    const verdict = judge({
      a: { surface: place(BIG, [0, 0, 0]) }, b: { surface: bent }, tolerance: TOLERANCE, budget: PLENTY,
    });
    assert.ok(verdict.type === "beyond");
    near(verdict.depth, 0.1, 1e-12);
  });

  test("reads a body right beside an unused vertex, a collapsed triangle and a great translation", () => {
    const lies = (big: AutoMoviePhysicsSurfaceCrossing.ISurface, origin: Point, within: number): void => {
      const verdict = judge({
        a: { surface: big }, b: { surface: place(SMALL, origin) }, tolerance: TOLERANCE, budget: PLENTY,
      });
      assert.ok(verdict.type === "beyond");
      near(verdict.depth, 0.1, within);
    };
    // The unused vertex comes first at the place of a used one, and the bend moves it far away.
    const twin = AutoMoviePhysicsSurfaceCrossing.prepareShape({
      positions: [0, 0, 0, ...Array.from(BIG.positions)],
      indices: Array.from(BIG.indices, (vertex: number): number => vertex + 1),
      closed: true,
    });
    const frame: Float64Array = shifted([0, 0, 0]);
    lies(AutoMoviePhysicsSurfaceCrossing.place({ shape: twin, frame }), [0.9, 0.25, 0.25], 1e-12);
    lies(
      AutoMoviePhysicsSurfaceCrossing.place({
        shape: twin, frame, positions: [1e6, 1e6, 1e6, ...Array.from(BIG.positions)],
      }),
      [0.9, 0.25, 0.25],
      1e-12,
    );

    // Vertex 8 halves the edge from 1 to 3 for one of its two faces, and a triangle without area
    // shuts the seam.
    const seam: Part = {
      ...BIG,
      positions: [...Array.from(BIG.positions), 1, 0.5, 0],
      indices: [
        0, 2, 1, 1, 2, 3, 4, 5, 6, 5, 7, 6, 0, 1, 4, 1, 5, 4, 2, 6, 3, 3, 6, 7, 0, 4, 2, 2, 4, 6,
        1, 8, 5, 8, 3, 5, 3, 7, 5, 1, 3, 8,
      ],
    };
    lies(place(seam, [0, 0, 0]), [0.9, 0.25, -0.25], 1e-12);
    const admitted = judge({
      a: { surface: place(seam, [0, 0, 0]), labels: Array.from({ length: 9 }, () => 7) },
      b: { surface: place(SMALL, [0.9, 0.25, -0.25]) },
      allowances: [{ a: [7], depth: 0.12 }],
      tolerance: TOLERANCE,
      budget: PLENTY,
    });
    assert.ok(admitted.type === "admitted");
    near(admitted.depth, 0.1, 1e-12);

    // The body stands 2^20 m from the origin of its frame, which lies as far on the other side.
    const far: number = 1048576;
    lies(place(box([far, 0, 0], [far + 1, 1, 1]), [-far, 0, 0]), [0.9, 0.25, 0.25], 1e-8);
  });

  test("asks every region of the other surface that an edge runs along, and none beside it", () => {
    // A bar of three lengths along x with one label for each ring, and a rod sunk 0.05 m along it.
    const bar: Part = {
      positions: [0, 1, 2, 3].flatMap((x) => [x, 0, 0, x, 1, 0, x, 1, 1, x, 0, 1]),
      indices: [0, 1, 2].flatMap((i) =>
        [0, 1, 2, 3].flatMap((k) => {
          const [a, b] = [4 * i + k, 4 * i + ((k + 1) % 4)];
          return [a, a + 4, b, b, a + 4, b + 4];
        }),
      ).concat([0, 1, 2, 0, 2, 3], [12, 14, 13, 12, 15, 14]),
      closed: true,
      error: 0,
    };
    const ask = (start: number, rings: readonly number[], only: readonly number[]) =>
      judge({
        a: { surface: place(bar, [0, 0, 0]), labels: rings.flatMap((x) => [x, x, x, x]), only },
        b: { surface: place(box([start, 0.95, 0.4], [2.8, 1.5, 0.6]), [0, 0, 0]) },
        tolerance: 0.00001,
        budget: 20_000,
      });
    // The rod ends 0.3 m before the region that is asked, which few tests tell.
    const beside = ask(0.8, [2, 1, 1, 1], [2]);
    assert.equal(beside.type, "clear");
    assert.ok(beside.tests < 2_000, `${beside.tests} tests`);
    assert.equal(ask(0.4, [2, 1, 1, 1], [2]).type, "beyond");

    // A blade sunk 0.03 m into one large triangle. Its ends and its middle lie where 0.9 m is
    // admitted, and between them it passes the region of the third corner.
    const [from, to]: readonly Point[] = [[0.05, 1, 2], [3.2, 1, 0.05]];
    const along: Point = [to![0] - from![0], 0, to![2] - from![2]];
    const length: number = Math.sqrt(along[0] * along[0] + along[2] * along[2]);
    const blade = AutoMoviePhysicsSurfaceCrossing.place({
      shape: AutoMoviePhysicsSurfaceCrossing.prepareShape(box([0, -0.03, -0.001], [1, 1, 0.001])),
      frame: [...along, 0, 1, 0, -along[2] / length, 0, along[0] / length, ...from!],
    });
    const cut = (corner: number) =>
      judge({
        a: {
          surface: place(box([0, 0, 0], [4, 1, 4]), [0, 0, 0]),
          labels: [0, 0, corner, 0, 0, 0, 0, 0],
        },
        b: { surface: blade },
        allowances: [{ a: [0], depth: 0.9 }],
        tolerance: 0.00001,
        budget: 20_000,
      });
    assert.equal(cut(0).type, "admitted");
    const beyond = cut(9);
    assert.ok(beyond.type === "beyond");
    assert.deepEqual([beyond.labelA, beyond.allowed], [9, 0]);
    near(beyond.depth, 0.03, 1e-12);
  });

  test("judges a region of a surface alone, by the place of a cut and by the place of a depth", () => {
    // A bar of three lengths along x. Its middle goes through a sheet, and its last end into a body.
    const xs: readonly number[] = [0, 1, 2, 3];
    const ring: readonly (readonly [number, number])[] = [[-0.1, -0.1], [0.1, -0.1], [0.1, 0.1], [-0.1, 0.1]];
    const at = (i: number, k: number): number => 4 * i + (k % 4);
    const sides: number[] = [0, 1, 2].flatMap((i) =>
      [0, 1, 2, 3].flatMap((k) => [
        at(i, k), at(i, k + 1), at(i + 1, k), at(i, k + 1), at(i + 1, k + 1), at(i + 1, k),
      ]),
    );
    const bar: Part = {
      positions: xs.flatMap((x) => ring.flatMap(([y, z]) => [x, y, z])),
      indices: [...sides, 0, 2, 1, 0, 3, 2, 12, 13, 14, 12, 14, 15],
      closed: true,
      error: 0,
    };
    // One label for each ring of the bar.
    const labels: number[] = xs.flatMap((x) => [x, x, x, x]);
    const wall: Part = sheet([[1.5, -9, -9], [1.5, 9, -9], [1.5, 9, 9], [1.5, -9, 9]]);
    const stop: Part = box([2.9, -1, -1], [5, 1, 1]);
    const ask = (other: Part, only: readonly number[] | undefined, swapped: boolean): string => {
      const sideOf = {
        surface: place(bar, [0, 0, 0]), labels, ...(only === undefined ? {} : { only }),
      };
      const rest = { surface: place(other, [0, 0, 0]) };
      return judge({
        a: swapped ? rest : sideOf, b: swapped ? sideOf : rest, tolerance: TOLERANCE, budget: PLENTY,
      }).type;
    };
    for (const swapped of [false, true]) {
      assert.deepEqual(
        [undefined, [1, 2], [0], [3], []].map((only) => ask(wall, only, swapped)),
        ["beyond", "beyond", "clear", "clear", "clear"],
      );
      assert.deepEqual(
        [undefined, [3], [2], [0, 1]].map((only) => ask(stop, only, swapped)),
        ["beyond", "beyond", "clear", "clear"],
      );
    }
  });

  test("refuses incomplete and out-of-range triangle data before building the form", () => {
    for (const indices of [[0, 1], [0, 1, 3], [0, -1, 1], [0, 0.5, 2]])
      assert.throws(() => AutoMoviePhysicsSurfaceCrossing.prepareShape({
        positions: [0, 0, 0, 1, 0, 0, 0, 1, 0], indices, closed: false,
      }), RangeError);
    assert.throws(() => AutoMoviePhysicsSurfaceCrossing.prepareShape({
      positions: [0, 0], indices: [], closed: false,
    }), RangeError);
  });

  test("#8332: measureCrossingExtent visits each distinct used vertex once and disjoint pairs skip posing", () => {
    for (const subdivs of [1, 2]) {
      let mesh: Part = BIG;
      for (let s = 0; s < subdivs; ++s) mesh = quarter(mesh);
      // Append an unused stray vertex far outside the box to verify unused vertices are excluded.
      const positionsWithStray: number[] = [...Array.from(mesh.positions), 1e6, -1e6, 1e6];
      const usedCount: number = mesh.positions.length / 3;
      const shape = AutoMoviePhysicsSurfaceCrossing.prepareShape({
        positions: positionsWithStray,
        indices: mesh.indices,
        closed: true,
      });
      let posReads: number = 0;
      const countedPos = new Proxy(positionsWithStray, {
        get(target, prop) {
          if (typeof prop === "string" && /^\d+$/.test(prop)) ++posReads;
          return Reflect.get(target, prop);
        },
      });
      const placedA = AutoMoviePhysicsSurfaceCrossing.place({
        shape,
        frame: [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0],
        positions: countedPos,
      });
      // Every used vertex is read once (3 * usedCount), strictly below per-triangle-corner 3 * indices.length (~18 * usedCount).
      assert.ok(
        posReads <= 3 * usedCount,
        `expected <= ${3 * usedCount} position reads (old corner scan = ${3 * mesh.indices.length}), got ${posReads}`,
      );
      assert.ok(3 * mesh.indices.length > 3 * usedCount);

      // Disjoint pair (ignoring the stray 1e6 vertex!) rejects early at AABB level with 0 triangle tests and 0 extra reads.
      const placedFar = AutoMoviePhysicsSurfaceCrossing.place({
        shape,
        frame: [1, 0, 0, 0, 1, 0, 0, 0, 1, 5, 0, 0],
      });
      const beforeJudgeReads: number = posReads;
      const verdict = AutoMoviePhysicsSurfaceCrossing.judge({
        a: { surface: placedA },
        b: { surface: placedFar },
        tolerance: TOLERANCE,
        budget: PLENTY,
      });
      assert.equal(verdict.type, "clear");
      assert.equal(verdict.tests, 0);
      assert.equal(posReads, beforeJudgeReads);

      // Positive control: overlapping pair poses and reports crossing.
      const placedOverlap = AutoMoviePhysicsSurfaceCrossing.place({
        shape,
        frame: [1, 0, 0, 0, 1, 0, 0, 0, 1, 0.5, 0, 0],
      });
      const hit = AutoMoviePhysicsSurfaceCrossing.judge({
        a: { surface: placedA },
        b: { surface: placedOverlap },
        tolerance: TOLERANCE,
        budget: PLENTY,
      });
      assert.equal(hit.type, "beyond");
      assert.ok(hit.tests > 0);
    }
  });

  test("skips partner Sets at cold prepare, avoids Map/Set/Float64Array churn at rest, and skips vertex reads on unbent place at N=8 and 2N=16", () => {
    const OrigMap = globalThis.Map;
    const OrigSet = globalThis.Set;
    const OrigFloat64 = globalThis.Float64Array;

    // 1. Unbent place() performs 0 vertex reads on shape positions.
    let shapePosReads: number = 0;
    const trackedPos = new Proxy(Array.from(BIG.positions), {
      get(target, prop) {
        if (typeof prop === "string" && /^\d+$/.test(prop)) ++shapePosReads;
        return Reflect.get(target, prop);
      },
    });
    const trackedShape = AutoMoviePhysicsSurfaceCrossing.prepareShape({
      positions: trackedPos,
      indices: BIG.indices,
      closed: true,
    });
    const readsAfterShape: number = shapePosReads;
    assert.ok(readsAfterShape > 0);
    const unbentA = AutoMoviePhysicsSurfaceCrossing.place({
      shape: trackedShape,
      frame: [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0],
    });
    const unbentB = AutoMoviePhysicsSurfaceCrossing.place({
      shape: trackedShape,
      frame: [1, 0, 0, 0, 1, 0, 0, 0, 1, 5, 0, 0],
    });
    assert.equal(shapePosReads, readsAfterShape, "unbent place() must read 0 shape vertices");
    assert.equal(
      AutoMoviePhysicsSurfaceCrossing.judge({
        a: { surface: unbentA },
        b: { surface: unbentB },
        tolerance: TOLERANCE,
        budget: PLENTY,
      }).tests,
      0,
    );
    assert.equal(shapePosReads, readsAfterShape);

    // 2. Cold session prepare() allocates bounded O(1) Sets (lazy partners), and at-rest read()
    //    allocates 0 Maps, 0 Sets, and 0 Float64Arrays at N=8 and 2N=16.
    for (const count of [8, 16]) {
      let prepSets: number = 0;
      (globalThis as { Set: typeof Set }).Set = new Proxy(OrigSet, {
        construct(target, argArray, newTarget) {
          ++prepSets;
          return Reflect.construct(target, argArray, newTarget);
        },
      });
      let session: AutoMoviePhysicsSurfaceCrossing.ISession;
      try {
        session = AutoMoviePhysicsSurfaceCrossing.prepare({
          parts: Array.from({ length: count }, () => ({ shape: trackedShape, error: 0 })),
          exclusions: [],
          gives: [],
          tolerance: TOLERANCE,
        });
      } finally {
        (globalThis as { Set: typeof Set }).Set = OrigSet;
      }
      // Only excluded + reusable moved Sets (never N eager partner Sets).
      assert.ok(prepSets <= 2, `N=${count}: cold prepare allocated ${prepSets} Sets (expected <= 2)`);
      assert.equal(shapePosReads, readsAfterShape, `N=${count}: cold prepare must read 0 vertices`);

      const places = new Float64Array(12 * count);
      for (let i: number = 0; i < count; ++i) {
        const base: number = 12 * i;
        places[base] = 1;
        places[base + 4] = 1;
        places[base + 8] = 1;
        places[base + 9] = i * 4;
      }
      const firstRead = session.read({ places, budget: PLENTY });
      assert.equal(firstRead.coverage.pairs, 0);

      // Subsequent rest read with empty allowances allocates 0 Maps, 0 Sets, 0 Float64Arrays.
      let restMaps: number = 0;
      let restSets: number = 0;
      let restF64s: number = 0;
      (globalThis as { Map: typeof Map }).Map = new Proxy(OrigMap, {
        construct(target, argArray, newTarget) {
          ++restMaps;
          return Reflect.construct(target, argArray, newTarget);
        },
      });
      (globalThis as { Set: typeof Set }).Set = new Proxy(OrigSet, {
        construct(target, argArray, newTarget) {
          ++restSets;
          return Reflect.construct(target, argArray, newTarget);
        },
      });
      (globalThis as { Float64Array: typeof Float64Array }).Float64Array = new Proxy(OrigFloat64, {
        construct(target, argArray, newTarget) {
          ++restF64s;
          return Reflect.construct(target, argArray, newTarget);
        },
      });
      let restRead: AutoMoviePhysicsSurfaceCrossing.IRead;
      try {
        restRead = session.read({ places, allowances: [], budget: PLENTY });
      } finally {
        (globalThis as { Map: typeof Map }).Map = OrigMap;
        (globalThis as { Set: typeof Set }).Set = OrigSet;
        (globalThis as { Float64Array: typeof Float64Array }).Float64Array = OrigFloat64;
      }
      assert.equal(restRead.coverage.judged, 0);
      assert.equal(restRead.coverage.tests, 0);
      assert.equal(restMaps, 0, `N=${count}: rest read allocated ${restMaps} Maps`);
      assert.equal(restSets, 0, `N=${count}: rest read allocated ${restSets} Sets`);
      assert.equal(restF64s, 0, `N=${count}: rest read allocated ${restF64s} Float64Arrays`);
    }
  });
});
