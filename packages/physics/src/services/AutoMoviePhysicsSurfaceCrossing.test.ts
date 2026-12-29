import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { placeCrossingShape } from "../internal/surface-crossing/placeCrossingShape";
import { poseCrossingPart } from "../internal/surface-crossing/poseCrossingPart";
import { AutoMoviePhysicsSurfaceCrossing } from "./AutoMoviePhysicsSurfaceCrossing";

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
      const pending = session.read({ places, budget: 0 });
      assert.deepEqual(pending.left, pairs.map(({ a, b }) => ({ a, b, reason: "budget" })));
      const full = session.read({ places, budget: PLENTY });
      assert.equal(full.coverage.pairs, pairs.length);
      assert.deepEqual(full.left, []);
      assert.deepEqual(full.findings.map(({ a, b }) => ({ a, b })),
        pairs.filter(({ a, b }) => Math.abs(positions[a]! - positions[b]!) < 0.5));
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
    const fixed = AutoMoviePhysicsSurfaceCrossing.place({
      shape: AutoMoviePhysicsSurfaceCrossing.prepareShape(BIG), frame: shifted(origin), positions,
    });
    const before = reads;
    for (const x of [0.9, 2, 0.8, 0.9]) {
      const partner: Point = [x, 0.25, 0.25];
      const query = (surface: AutoMoviePhysicsSurfaceCrossing.ISurface) => judge({
        a: { surface }, b: { surface: place(SMALL, partner) }, tolerance: TOLERANCE, budget: PLENTY,
      });
      const found = query(fixed);
      assert.deepEqual(found, query(place(BIG, origin)));
      assert.equal(found.type, x === 2 ? "clear" : "beyond");
      assert.equal(reads - before, positions.length);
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
