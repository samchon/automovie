import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMoviePhysicsSurfaceCrossing } from "./AutoMoviePhysicsSurfaceCrossing";
import { AutoMoviePhysicsSurfaceGap } from "./AutoMoviePhysicsSurfaceGap";

type Point = readonly [number, number, number];
type Shape = AutoMoviePhysicsSurfaceCrossing.IShape;
type Surface = AutoMoviePhysicsSurfaceCrossing.ISurface;

const TOLERANCE: number = 1e-5;

/** The triangles of boxes, each given by its middle and its three sides. */
function boxes(...solids: readonly (readonly [middle: Point, sides: Point])[]): {
  positions: number[];
  indices: number[];
  closed: boolean;
} {
  const positions: number[] = [];
  const indices: number[] = [];
  for (const [middle, sides] of solids) {
    const first: number = positions.length / 3;
    for (let i: number = 0; i < 8; ++i)
      for (let axis: number = 0; axis < 3; ++axis)
        positions.push(middle[axis]! + (i & (1 << axis) ? 0.5 : -0.5) * sides[axis]!);
    for (
      const vertex of
      [
        0, 2, 1, 1, 2, 3, 4, 5, 6, 5, 7, 6, 0, 1, 4, 1, 5, 4,
        2, 6, 3, 3, 6, 7, 0, 4, 2, 2, 4, 6, 1, 3, 5, 3, 7, 5,
      ]
    )
      indices.push(first + vertex);
  }
  return { positions, indices, closed: true };
}

/** A ball of rings about the y axis. */
function ball(radius: number): { positions: number[]; indices: number[]; closed: boolean } {
  const rings: number = 12;
  const sides: number = 24;
  const positions: number[] = [0, radius, 0];
  for (let i: number = 1; i < rings; ++i)
    for (let j: number = 0; j < sides; ++j) {
      const down: number = (Math.PI * i) / rings;
      const round: number = (2 * Math.PI * j) / sides;
      positions.push(
        radius * Math.sin(down) * Math.cos(round),
        radius * Math.cos(down),
        radius * Math.sin(down) * Math.sin(round),
      );
    }
  positions.push(0, -radius, 0);
  const indices: number[] = [];
  const at = (ring: number, side: number): number =>
    ring === 0
      ? 0
      : ring === rings
        ? 1 + (rings - 1) * sides
        : 1 + (ring - 1) * sides + (side % sides);
  for (let i: number = 0; i < rings; ++i)
    for (let j: number = 0; j < sides; ++j) {
      if (i > 0) indices.push(at(i, j), at(i, j + 1), at(i + 1, j));
      if (i < rings - 1) indices.push(at(i, j + 1), at(i + 1, j + 1), at(i + 1, j));
    }
  return { positions, indices, closed: true };
}

const make = AutoMoviePhysicsSurfaceCrossing.prepareShape;

/** A frame that turns about the y axis, then moves. Its axes have a length, negative to mirror. */
function frame(origin: Point, turn: number = 0, sizes: Point = [1, 1, 1]): number[] {
  const c: number = Math.cos(turn);
  const s: number = Math.sin(turn);
  return [
    c * sizes[0], 0, -s * sizes[0],
    0, sizes[1], 0,
    s * sizes[2], 0, c * sizes[2],
    ...origin,
  ];
}

function put(shape: Shape, origin: Point, turn?: number, sizes?: Point): Surface {
  return AutoMoviePhysicsSurfaceCrossing.place({ shape, frame: frame(origin, turn, sizes) });
}

function still(surface: Surface): AutoMoviePhysicsSurfaceGap.IWayProps {
  return { from: surface, to: surface };
}

/** When two ways may meet, by the order in which they are given. */
function meet(
  a: AutoMoviePhysicsSurfaceGap.IWayProps,
  b: AutoMoviePhysicsSurfaceGap.IWayProps,
): AutoMoviePhysicsSurfaceGap.IMeeting | null {
  const way = AutoMoviePhysicsSurfaceGap.prepareWay;
  return AutoMoviePhysicsSurfaceGap.boundMeeting({ a: way(a), b: way(b), tolerance: TOLERANCE });
}

/** The numbers of a list, with a count of how often one of them was read. */
function counted(values: readonly number[]): { values: ArrayLike<number>; reads: () => number } {
  let reads: number = 0;
  return {
    values: new Proxy([...values], {
      get: (target: number[], key: string | symbol): unknown => {
        if (typeof key === "string" && /^\d+$/.test(key)) ++reads;
        return Reflect.get(target, key);
      },
    }),
    reads: (): number => reads,
  };
}

function near(actual: number, expected: number, within: number): void {
  assert.ok(Math.abs(actual - expected) <= within, `${actual} is not ${expected}`);
}

/** Places of the vertices of a shape, stretched and moved, as a bent surface has them. */
function bend(
  stated: { readonly positions: readonly number[] },
  shape: Shape,
  origin: Point,
  sizes: Point = [1, 1, 1],
): Surface {
  return AutoMoviePhysicsSurfaceCrossing.place({
    shape,
    frame: frame([0, 0, 0]),
    positions: stated.positions.map(
      (value: number, i: number): number => value * sizes[i % 3]! + origin[i % 3]!,
    ),
  });
}

/** An upright and a lying leg that leave the corner open. */
const ANGLE = boxes([[-0.75, 0, 0], [0.5, 2, 0.5]], [[0.25, -0.75, 0], [1.5, 0.5, 0.5]]);

describe("AutoMoviePhysicsSurfaceGap", () => {
  test("checks a shared proof and a stationary way against fresh geometry after moves and undo", () => {
    const cube = () => make(boxes([[0, 0, 0], [1, 1, 1]]));
    const shape = cube();
    const a = put(shape, [0, 0, 0]);
    const b = put(shape, [2, 0, 0]);
    const proof = AutoMoviePhysicsSurfaceGap.prove({ a, b, least: 0.1 });
    assert.ok(proof);
    const stationary = AutoMoviePhysicsSurfaceGap.prepareWay(still(a));
    for (const x of [2, 0.75, 2]) {
      const moved = put(shape, [x, 0, 0]);
      const freshA = put(cube(), [0, 0, 0]);
      const freshB = put(cube(), [x, 0, 0]);
      const holds = AutoMoviePhysicsSurfaceGap.holds({ proof, a, b: moved });
      assert.equal(holds, x === 2);
      assert.equal(holds, AutoMoviePhysicsSurfaceGap.prove({ a: freshA, b: freshB, least: 0.1 }) !== null);
      const result = AutoMoviePhysicsSurfaceGap.boundMeeting({
        a: stationary, b: AutoMoviePhysicsSurfaceGap.prepareWay({ from: b, to: moved }), tolerance: TOLERANCE,
      });
      assert.deepEqual(result, meet(still(freshA), { from: put(freshB.shape, [2, 0, 0]), to: freshB }));
      assert.equal(result === null, x === 2);
    }
  });

  test("checks shallow passage with a shared way against fresh geometry after edits and undo", () => {
    const way = AutoMoviePhysicsSurfaceGap.prepareWay;
    const floor = () => way(still(put(make(boxes([[0, -0.05, 0], [4, 0.1, 4]])), [0, 0, 0])));
    const roll = (shape: Shape, low: number) => way({
      from: put(shape, [-1, 0.25, 0]),
      to: put(shape, [1, 0.25 - low, 0]),
    });
    const sphere = make(ball(0.25));
    const fixed = floor();
    const original = roll(sphere, 0);
    const lower = roll(sphere, 0.01);
    for (const [low, depth, expected] of [
      [0, 0, true], [0.01, 0, false], [0.01, 0.011, true], [0.01, 0, false], [0, 0, true],
    ] as const) {
      const check = (a: AutoMoviePhysicsSurfaceGap.IWay, b: AutoMoviePhysicsSurfaceGap.IWay) =>
        AutoMoviePhysicsSurfaceGap.sinksNoDeeper({ a, b, depth, tolerance: TOLERANCE });
      const result = check(low === 0 ? original : lower, fixed);
      assert.equal(result, expected);
      assert.equal(result, check(roll(make(ball(0.25)), low), floor()));
    }
  });

  describe("prove", () => {
    test("proves the distance of faces, edges and corners, at any size and place", () => {
      const cube = boxes([[0, 0, 0], [1, 1, 1]]);
      for (const size of [0.001, 1, 1000])
        for (const away of [0, 1000]) {
          const shape: Shape = make({
            ...cube,
            positions: cube.positions.map((value: number): number => value * size),
          });
          const sides: readonly (readonly [Point, number])[] = [
            [[1.25, 0.3, 0.2], 0.25],
            [[1.3, 1.4, 0.2], 0.5],
            [[1.2, 1.2, 1.1], 0.3],
          ];
          for (const [[x, y, z], gap] of sides) {
            const a: Surface = put(shape, [away, away, -away]);
            const b: Surface = put(shape, [away + size * x, away + size * y, size * z - away]);
            const wanted: number = 0.999 * gap * size;
            const proof = AutoMoviePhysicsSurfaceGap.prove({ a, b, least: wanted });
            assert.ok(proof !== null && proof.gap > wanted && !proof.nested);
            near(proof.gap, gap * size, 2e-3 * gap * size);
            assert.equal(
              AutoMoviePhysicsSurfaceGap.prove({ a, b, least: 1.001 * gap * size }),
              null,
            );
          }
        }
    });

    test("never proves more than the distance of leaning plates whose boxes overlap", () => {
      // Half a right angle about z, so the boxes of the plates and of all their triangles meet.
      const half: number = Math.SQRT1_2;
      const lean = (gap: number): number[] => [
        half, half, 0, -half, half, 0, 0, 0, 1, -half * gap, half * gap, 0,
      ];
      const shape: Shape = make(boxes([[0, 0, 0], [2, 0.04, 1]]));
      const small: Shape = make(boxes([[0, 0, 0], [1, 0.04, 0.5]]));
      const a: Surface = AutoMoviePhysicsSurfaceCrossing.place({ shape, frame: lean(0) });
      const b: Surface = AutoMoviePhysicsSurfaceCrossing.place({ shape: small, frame: lean(0.12) });
      const proof = AutoMoviePhysicsSurfaceGap.prove({ a, b, least: 0.001 });
      assert.ok(proof !== null && proof.gap > 0.001 && proof.gap <= 0.08);
      assert.equal(AutoMoviePhysicsSurfaceGap.prove({ a, b, least: 0.0801 }), null);
    });

    test("measures stretched, skewed and mirrored frames in the world", () => {
      const shape: Shape = make(boxes([[0, 0, 0], [1, 1, 1]]));
      const a: Surface = put(shape, [0, 0, 0], 0, [4, -0.5, 2]);
      const b: Surface = put(shape, [2.6, 0, 0], 0, [1, 3, 1]);
      assert.ok(AutoMoviePhysicsSurfaceGap.prove({ a, b, least: 0.0999 }) !== null);
      assert.equal(AutoMoviePhysicsSurfaceGap.prove({ a, b, least: 0.1001 }), null);
      // The y axis leans to x by its own length, so the top reaches to 1.
      const skewed: Surface = AutoMoviePhysicsSurfaceCrossing.place({
        shape,
        frame: [1, 0, 0, 1, 1, 0, 0, 0, 1, 0, 0, 0],
      });
      for (const surfaces of [[skewed, put(shape, [1.6, 0, 0])], [put(shape, [1.6, 0, 0]), skewed]]) {
        const [one, other] = surfaces;
        assert.ok(AutoMoviePhysicsSurfaceGap.prove({ a: one!, b: other!, least: 0.0999 }) !== null);
        assert.equal(AutoMoviePhysicsSurfaceGap.prove({ a: one!, b: other!, least: 0.1001 }), null);
      }
    });

    test("measures a body that its frame presses flat, whichever of the two it is", () => {
      const cube: Shape = make(boxes([[0, 0, 0], [1, 1, 1]]));
      const flat: Surface = put(cube, [0, 0, 0], 0, [1, 0, 1]);
      const angle: Surface = put(make(ANGLE), [0.2, 0.3, 0]);
      const above: Surface = put(cube, [0, 0.6, 0]);
      for (const [a, b] of [[flat, above], [above, flat]]) {
        assert.ok(AutoMoviePhysicsSurfaceGap.prove({ a: a!, b: b!, least: 0.0999 }) !== null);
        assert.equal(AutoMoviePhysicsSurfaceGap.prove({ a: a!, b: b!, least: 0.1001 }), null);
      }
      // The plate at 0 lies in the box of the angle, 0.2 above its lying leg.
      const small: Surface = put(cube, [0.5, 0, 0], 0, [0.4, 0, 0.4]);
      for (const [a, b] of [[small, angle], [angle, small]]) {
        assert.ok(AutoMoviePhysicsSurfaceGap.prove({ a: a!, b: b!, least: 0.1999 }) !== null);
        assert.equal(AutoMoviePhysicsSurfaceGap.prove({ a: a!, b: b!, least: 0.2001 }), null);
      }
    });

    test("proves nothing for surfaces that touch or cross without a near corner or edge", () => {
      const cube: Shape = make(boxes([[0, 0, 0], [1, 1, 1]]));
      assert.equal(
        AutoMoviePhysicsSurfaceGap.prove({ a: put(cube, [0, 0, 0]), b: put(cube, [1, 0, 0]) }),
        null,
      );
      const sheet: Shape = make({
        positions: [-9, 0, -9, -9, 0, 9, 9, 0, 9, 9, 0, -9],
        indices: [0, 1, 2, 0, 2, 3],
        closed: false,
      });
      const rod: Shape = make(boxes([[0, 0, 0], [0.01, 4, 0.01]]));
      assert.equal(
        AutoMoviePhysicsSurfaceGap.prove({ a: put(sheet, [0, 0, 0]), b: put(rod, [3, 0, -4]) }),
        null,
      );
    });

    test("tells a piece that lies in a closed surface, wherever it stands in the list", () => {
      const holder: Surface = put(make(boxes([[0, 0, 0], [2, 1, 1]])), [5, 0, 0], Math.PI / 2);
      const small: Point = [0.001, 0.001, 0.001];
      // The turned box spans 4.5 to 5.5 along x and -1 to 1 along z.
      const around: readonly Point[] = [
        [4.3, 0.1, 0.1], [5, 0.7, 0.2], [5, 0.1, 1.2], [5.8, -0.1, -0.9],
      ];
      const strands = (places: readonly Point[]): Surface =>
        put(make(boxes(...places.map((place) => [place, small] as const))), [0, 0, 0]);
      const outside = AutoMoviePhysicsSurfaceGap.prove({ a: strands(around), b: holder });
      assert.equal(outside?.nested, false);
      for (let i: number = 0; i <= around.length; ++i) {
        const mover: Surface = strands([
          ...around.slice(0, i), [5.1, 0.12, 0.83], ...around.slice(i),
        ]);
        assert.equal(AutoMoviePhysicsSurfaceGap.prove({ a: mover, b: holder })?.nested, true);
        assert.equal(AutoMoviePhysicsSurfaceGap.prove({ a: holder, b: mover })?.nested, true);
      }
    });

    test("takes the error of the vertices off, reads a bent surface, and one without triangles", () => {
      const stated = boxes([[0, 0, 0], [1, 1, 1]]);
      const shape: Shape = make(stated);
      const a: Surface = put(shape, [0, 0, 0]);
      const vague: Surface = AutoMoviePhysicsSurfaceCrossing.place({
        shape,
        frame: frame([1.1, 0, 0]),
        error: 0.05,
      });
      near(AutoMoviePhysicsSurfaceGap.prove({ a, b: vague })!.gap, 0.05, 1e-12);
      const bent: Surface = bend(stated, shape, [1.2, 0, 0], [1.2, 1, 1]);
      near(AutoMoviePhysicsSurfaceGap.prove({ a, b: bent })!.gap, 0.1, 1e-12);
      const none: Surface = put(make({ positions: [], indices: [], closed: false }), [0, 0, 0]);
      assert.deepEqual(
        [AutoMoviePhysicsSurfaceGap.prove({ a, b: none })!.gap],
        [Infinity],
      );
    });

    test("reads no vertex of surfaces whose boxes keep apart", () => {
      const stated = ball(1);
      let reads: number = 0;
      const positions: ArrayLike<number> = new Proxy(stated.positions, {
        get: (target, key): unknown => {
          if (typeof key === "string" && /^\d+$/.test(key)) ++reads;
          return Reflect.get(target, key);
        },
      });
      const shape: Shape = make({ ...stated, positions });
      // The box of the turned one reaches cos 0.3 + sin 0.3 = 1.25 along x.
      const [a, b] = [put(shape, [0, 0, 0]), put(shape, [2.4, 0, 0], 0.3)];
      reads = 0;
      assert.ok(AutoMoviePhysicsSurfaceGap.prove({ a, b }) !== null);
      assert.equal(reads, 0);
    });
  });

  test("holds a proof while the way of one as seen from the other is shorter than the gap", () => {
    const shape: Shape = make(boxes([[0, 0, 0], [1, 1, 1]]));
    const [a, b] = [put(shape, [0, 0, 0]), put(shape, [1.1, 0, 0])];
    const proof = AutoMoviePhysicsSurfaceGap.prove({ a, b })!;
    const holds = (one: Surface, other: Surface): boolean =>
      AutoMoviePhysicsSurfaceGap.holds({ proof, a: one, b: other });
    assert.equal(holds(a, put(shape, [1.01, 0, 0])), true);
    assert.equal(holds(a, put(shape, [0.99, 0, 0])), false);
    // Both go round together, and then the second one lags behind.
    const turn: number = 1;
    const beside = (way: number): Point => [
      5 + way * Math.cos(turn), 2, 7 - way * Math.sin(turn),
    ];
    assert.equal(holds(put(shape, [5, 2, 7], turn), put(shape, beside(1.1), turn)), true);
    assert.equal(holds(put(shape, [5, 2, 7], turn), put(shape, beside(0.99), turn)), false);
    // The first one grows into the second one, which rests.
    assert.equal(holds(put(shape, [0, 0, 0], 0, [1.3, 1, 1]), b), false);
    const other: Shape = make(boxes([[0, 0, 0], [1.3, 1, 1]]));
    assert.equal(holds(a, put(other, [1.1, 0, 0])), false);
  });

  describe("boundMeeting", () => {
    function apart(
      a: AutoMoviePhysicsSurfaceGap.IWayProps,
      b: AutoMoviePhysicsSurfaceGap.IWayProps,
    ): boolean {
      const one: boolean = meet(a, b) === null;
      // The order of the two and the direction of the time mean nothing.
      for (
        const [c, d] of [
          [b, a],
          [{ from: a.to, to: a.from }, { from: b.to, to: b.from }],
        ]
      )
        assert.equal(meet(c!, d!) === null, one);
      return one;
    }

    test("the time of a meeting holds the true one, and no more than a tolerance beside it where the steps end", () => {
      const cube: Shape = make(boxes([[0, 0, 0], [1, 1, 1]]));
      const round: Shape = make(ball(0.5));
      const rests: Surface = put(cube, [0, 0, 0]);
      const pass = (shape: Shape, from: Point, to: Point) =>
        meet(still(rests), { from: put(shape, from), to: put(shape, to) })!;
      // Faces meet head on from x = -1 to x = 1, on a way of 6 m.
      const through = pass(cube, [-2, 0.2, 0], [4, 0.2, 0]);
      near(through.from, 1 / 6, 1e-9);
      near(through.to, 3 / 6, 1e-9);
      // At the end they touch, so only the beginning is bounded.
      const lands = pass(cube, [-3, 0, 0], [-1, 0, 0]);
      assert.equal(lands.to, 1);
      near(lands.from, 1, 1e-9);
      // The ball grazes an edge, slantwise to the gap, and the time of it still lies within. Its
      // facets hold a round ball whose radius is shorter by the cosine of half their angle, twice.
      const grazes = pass(round, [-3, 0.9, 0], [3, 0.9, 0]);
      const inner: number = 0.5 * Math.cos(Math.PI / 24) * Math.cos(Math.PI / 24);
      const half: number = 0.5 + Math.sqrt(inner * inner - 0.16);
      assert.ok(grazes.from <= (3 - half) / 6 && grazes.from > 0.2);
      assert.ok(grazes.to >= (3 + half) / 6 && grazes.to < 0.8);
    });

    test("the way of one surface is worked out once for all of its partners", () => {
      const stated = ball(0.5);
      const shape: Shape = make(stated);
      const ends = [counted(stated.positions), counted(stated.positions)] as const;
      const [from, to] = ends.map(({ values }): Surface =>
        AutoMoviePhysicsSurfaceCrossing.place({ shape, frame: frame([0, 0, 0]), positions: values }),
      );
      const body = AutoMoviePhysicsSurfaceGap.prepareWay({ from: from!, to: to! });
      const cube: Shape = make(boxes([[0, 0, 0], [1, 1, 1]]));
      const ask = (x: number, way: number): boolean =>
        AutoMoviePhysicsSurfaceGap.boundMeeting({
          a: body,
          b: AutoMoviePhysicsSurfaceGap.prepareWay({
            from: put(cube, [x, 0.9, 0.9]),
            to: put(cube, [x + way, 0.9, 0.9]),
          }),
          tolerance: TOLERANCE,
        }) === null;
      // The boxes meet, so the triangles decide.
      assert.equal(ask(0, 0.01), true);
      const first: number = ends[0].reads() + ends[1].reads();
      assert.ok(first > 0);
      for (let i: number = 1; i < 10; ++i) assert.equal(ask(0.01 * i, 0.01), true);
      assert.equal(ends[0].reads() + ends[1].reads(), first);
      const pushed = AutoMoviePhysicsSurfaceGap.prepareWay({
        from: put(cube, [1.2, 0, 0]), to: put(cube, [0.9, 0, 0]),
      });
      assert.deepEqual(
        AutoMoviePhysicsSurfaceGap.boundMeeting({ a: body, b: pushed, tolerance: TOLERANCE }),
        { from: 0, to: 1 },
      );
    });

    test("a pair that turns and moves as one keeps what it has, even a touch", () => {
      const head: Shape = make(ball(0.12));
      const pupil: Shape = make(ball(0.005));
      const turn: number = Math.PI / 3;
      for (const way of [0.13, 0.12])
        assert.equal(
          apart(
            { from: put(head, [0, 1.7, 0]), to: put(head, [1.2, 1.8, -0.8], turn) },
            {
              from: put(pupil, [0, 1.7, way]),
              to: put(pupil, [1.2 + way * Math.sin(turn), 1.8, way * Math.cos(turn) - 0.8], turn),
            },
          ),
          true,
        );
    });

    test("nothing thin or fast slips through between the ends, at any size", () => {
      for (const size of [0.01, 1, 100]) {
        const plate: Shape = make(boxes([[0, 0, 0], [size, size, 1e-4 * size]]));
        const pin: Shape = make(boxes([[0, 0, 0], [1e-3 * size, 1e-3 * size, 0.02 * size]]));
        assert.equal(
          apart(still(put(plate, [0, 0, 0])), {
            from: put(pin, [0, 0, -2 * size]),
            to: put(pin, [0, 0, 2 * size]),
          }),
          false,
        );
      }
    });

    test("a turning rod meets what its tip sweeps over, and nothing beyond it", () => {
      const rod: Shape = make(boxes([[0, 0, 0], [2, 0.05, 0.05]]));
      const post: Shape = make(boxes([[0, 0, 0], [0.1, 0.1, 0.1]]));
      const sweep = (turn: number, place: Point): boolean =>
        apart(
          { from: put(rod, [0, 0, 0]), to: put(rod, [0, 0, 0], turn) },
          still(put(post, place)),
        );
      assert.equal(sweep(Math.PI / 2, [0.65, 0, -0.65]), false);
      assert.equal(sweep(Math.PI - 1e-9, [0, 0, -0.5]), false);
      assert.equal(sweep(Math.PI - 1e-9, [0, 0, -1.3]), true);
    });

    test("a near pass along a face is proven at any size, also by a mirrored body", () => {
      for (const size of [0.01, 1, 100]) {
        const cube: Shape = make(boxes([[0, 0, 0], [size, size, size]]));
        assert.equal(
          apart(still(put(cube, [0, 0, 0])), {
            from: put(cube, [-3 * size, 1.001 * size, 0]),
            to: put(cube, [3 * size, 1.001 * size, 0]),
          }),
          true,
        );
      }
      const floor: Shape = make(boxes([[0, 0, 0], [2, 0.1, 2]]));
      const foot: Shape = make(boxes([[0, 0, 0], [0.1, 0.04, 0.2]]));
      assert.equal(
        apart(
          {
            from: put(foot, [0, 0.04, 0.2], 0, [1, -1, 1]),
            to: put(foot, [0, 0.05, -0.05], 0, [1, -1, 1]),
          },
          still(put(floor, [0, -0.05, 0])),
        ),
        true,
      );
    });

    test("where boxes overlap the triangles decide", () => {
      const round: Shape = make(ball(1));
      assert.equal(
        apart(still(put(round, [0, 0, 0])), {
          from: put(round, [1.55, 1.55, 0]),
          to: put(round, [1.57, 1.55, 0]),
        }),
        true,
      );
      const angle: Surface = put(make(ANGLE), [0, 0, 0]);
      const probe: Shape = make(ball(0.15));
      const pass = (from: Point, to: Point): boolean =>
        apart(still(angle), { from: put(probe, from), to: put(probe, to) });
      assert.equal(pass([0.2, 0.2, 0], [0.65, 0.65, 0]), true);
      assert.equal(pass([-1.3, 0.4, 0], [0.3, 0.4, 0]), false);
    });

    test("a body that grows is proven beside what it does not reach alone", () => {
      const cube: Shape = make(boxes([[0, 0, 0], [0.2, 0.2, 0.2]]));
      const grow = (way: number): boolean =>
        apart(still(put(cube, [0, 0, 0])), {
          from: put(cube, [way, 0, 0]),
          to: put(cube, [way, 0, 0], 0, [2, 2, 2]),
        });
      assert.equal(grow(1), true);
      assert.equal(grow(0.29), false);
    });

    test("a bent surface that goes by is proven, and one that goes through is not", () => {
      const stated = ball(0.1);
      const shape: Shape = make(stated);
      const wall: Shape = make(boxes([[0, 0, 0], [0.2, 0.2, 0.2]]));
      const pass = (height: number): boolean =>
        apart(
          {
            from: bend(stated, shape, [-1, height, 0]),
            to: bend(stated, shape, [1, height, 0], [1.2, 0.9, 1.1]),
          },
          still(put(wall, [0, 0, 0])),
        );
      assert.equal(pass(0.25), true);
      assert.equal(pass(0), false);
    });

    test("a turning body beside a bent one is not taken to go straight", () => {
      // The tip at (1, 0, 0) turns by a right angle to (0, 0, -1). Its chord passes the ball at
      // more than 0.15 m and its arc goes through it.
      const rod: Shape = make(boxes([[0, 0, 0], [2, 0.02, 0.02]]));
      const stated = ball(0.05);
      const shape: Shape = make(stated);
      const pass = (place: Point): boolean =>
        apart(
          { from: put(rod, [0, 0, 0]), to: put(rod, [0, 0, 0], Math.PI / 2) },
          { from: bend(stated, shape, place), to: bend(stated, shape, place, [1.01, 1, 1]) },
        );
      assert.equal(pass([0.7, 0, -0.7]), false);
      assert.equal(pass([1.2, 0, -1.2]), true);
    });
  });

  test("a body that lies on another one may roll and slide, and sink by the depth alone", () => {
    const floor: Surface = put(make(boxes([[0, -0.05, 0], [4, 0.1, 4]])), [0, 0, 0]);
    const round = ball(0.25);
    const shape: Shape = make(round);
    const way = AutoMoviePhysicsSurfaceGap.prepareWay;
    const sinks = (low: number, depth: number, turn: number = 0): boolean =>
      AutoMoviePhysicsSurfaceGap.sinksNoDeeper({
        a: way({ from: put(shape, [-1, 0.25, 0]), to: put(shape, [1, 0.25 - low, 0], turn) }),
        b: way(still(floor)),
        depth,
        tolerance: TOLERANCE,
      });
    assert.equal(sinks(0, 0), true);
    assert.equal(sinks(0.01, 0), false);
    assert.equal(sinks(0.01, 0.0101), true);
    // A turn by a tenth of a radian lifts an arc of 0.54 mm on the half diagonal.
    assert.equal(sinks(0, 0, 0.1), false);
    assert.equal(sinks(0, 0.0006, 0.1), true);
    const bent = AutoMoviePhysicsSurfaceGap.sinksNoDeeper({
      a: way({ from: bend(round, shape, [-1, 0.25, 0]), to: bend(round, shape, [1, 0.25, 0]) }),
      b: way(still(floor)),
      depth: 0,
      tolerance: TOLERANCE,
    });
    assert.equal(bent, true);
  });

  test("reads the vertices of two bodies that touch only where their boxes do not decide", () => {
    const stated = ball(0.25);
    const count = counted(stated.positions);
    const shape: Shape = make({ ...stated, positions: count.values });
    const floor: Shape = make(boxes([[0, -0.05, 0], [4, 0.1, 4]]));
    const way = AutoMoviePhysicsSurfaceGap.prepareWay;
    const sinks = (to: Surface, on: Surface): boolean => {
      const rolls = way({ from: to, to });
      const before: number = count.reads();
      const answer: boolean = AutoMoviePhysicsSurfaceGap.sinksNoDeeper({
        a: rolls, b: way(still(on)), depth: 0, tolerance: TOLERANCE,
      });
      reads = count.reads() - before;
      return answer;
    };
    let reads: number = 0;
    assert.equal(sinks(put(shape, [0, 0.25, 0]), put(floor, [0, 0, 0])), true);
    assert.equal(reads, 0);
    // Its box, turned about z, reaches below the floor, and the ball itself does not.
    const [c, s]: readonly number[] = [Math.cos(0.4), Math.sin(0.4)];
    const lean = (low: number): Surface =>
      AutoMoviePhysicsSurfaceCrossing.place({
        shape, frame: [c!, s!, 0, -s!, c!, 0, 0, 0, 1, 0, 0.25 - low, 0],
      });
    assert.equal(sinks(lean(0), put(floor, [0, 0, 0])), true);
    assert.ok(reads > 0);
    assert.equal(sinks(lean(0.03), put(floor, [0, 0, 0])), false);
    // Half a metre deep no direction can prove it, and the boxes tell that alone.
    assert.equal(sinks(lean(0.27), put(floor, [0, 0, 0])), false);
  });

  test("#8327: proveGap shares frame inversion with nesting check, handles flat frame without double inversion, and precomputes leaf B bounds", () => {
    const outer = make(boxes([[0, 0, 0], [2, 2, 2]]));
    const inner = make(boxes([[0, 0, 0], [0.5, 0.5, 0.5]]));
    const nestedProof = AutoMoviePhysicsSurfaceGap.prove({
      a: put(outer, [0, 0, 0]),
      b: put(inner, [0, 0, 0]),
      least: 0.5,
    });
    assert.ok(nestedProof !== null);
    assert.equal(nestedProof.nested, true);
    near(nestedProof.gap, 0.75, 1e-4);

    // Flat (singular) frame on `a` swaps to `b`'s frame without recursive double inversion.
    const flatA = AutoMoviePhysicsSurfaceCrossing.place({
      shape: inner,
      frame: [1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0],
    });
    const apartB = put(inner, [0, 0.8, 0]);
    const flatProof = AutoMoviePhysicsSurfaceGap.prove({ a: flatA, b: apartB, least: 0.1 });
    assert.ok(flatProof !== null);
    assert.equal(flatProof.nested, false);
    near(flatProof.gap, 0.55, 1e-4);

    // Both flat frames return null (cannot invert either frame).
    const flatB = AutoMoviePhysicsSurfaceCrossing.place({
      shape: inner,
      frame: [1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0.8, 0],
    });
    assert.equal(AutoMoviePhysicsSurfaceGap.prove({ a: flatA, b: flatB, least: 0.1 }), null);

    // Separated non-nested control with leaf triangle comparison (boxes overlap on Y via rotation).
    const tiltedA = put(inner, [0, 0, 0], 0.4);
    const closeB = put(inner, [0.85, 0, 0], -0.3);
    const closeProof = AutoMoviePhysicsSurfaceGap.prove({ a: tiltedA, b: closeB, least: 0.05 });
    assert.ok(closeProof !== null);
    assert.equal(closeProof.nested, false);
    assert.ok(closeProof.gap > 0.05 && closeProof.gap < 0.35);
  });

  test("holds(), sinksNoDeeper(), and prepareWay() avoid per-call frame allocations and reuse staged way data at N=8 and 2N=16", () => {
    const OrigFloat64 = globalThis.Float64Array;
    const sphereMesh = ball(0.25);
    const countedSphere = counted(sphereMesh.positions);
    const sphereShape: Shape = make({ ...sphereMesh, positions: countedSphere.values });
    const floorShape: Shape = make(boxes([[0, -0.05, 0], [4, 0.1, 4]]));

    // 1. holds() allocates 0 Float64Arrays and performs 0 vertex reads across repeated rigid moves.
    const a0 = put(sphereShape, [0, 1.0, 0]);
    const b0 = put(floorShape, [0, 0, 0]);
    const proof = AutoMoviePhysicsSurfaceGap.prove({ a: a0, b: b0, least: 0.1 });
    assert.ok(proof !== null);
    const movedA = put(sphereShape, [0.1, 0.9, 0]);
    const readsBeforeHolds: number = countedSphere.reads();
    let holdF64Allocs: number = 0;
    (globalThis as { Float64Array: typeof Float64Array }).Float64Array = new Proxy(OrigFloat64, {
      construct(target, argArray, newTarget) {
        ++holdF64Allocs;
        return Reflect.construct(target, argArray, newTarget);
      },
    });
    try {
      for (let i: number = 0; i < 8; ++i) {
        assert.equal(AutoMoviePhysicsSurfaceGap.holds({ proof, a: movedA, b: b0 }), true);
      }
    } finally {
      (globalThis as { Float64Array: typeof Float64Array }).Float64Array = OrigFloat64;
    }
    assert.equal(holdF64Allocs, 0, `holds() allocated ${holdF64Allocs} Float64Arrays`);
    assert.equal(countedSphere.reads(), readsBeforeHolds);

    // 2. sinksNoDeeper() allocates 0 Float64Arrays on both box-clear and BVH-descended box-ambiguous calls,
    //    and matches exact brute-force vertex minimum on a tilted sphere.
    const [c, s]: readonly number[] = [Math.cos(0.4), Math.sin(0.4)];
    const tilted = AutoMoviePhysicsSurfaceCrossing.place({
      shape: sphereShape,
      frame: [c!, s!, 0, -s!, c!, 0, 0, 0, 1, 0, 0.25, 0],
    });
    const tiltedWay = AutoMoviePhysicsSurfaceGap.prepareWay({ from: tilted, to: tilted });
    const floorWay = AutoMoviePhysicsSurfaceGap.prepareWay({ from: b0, to: b0 });
    // Warm shape.form() once so subsequent BVH extremal descents measure steady-state allocations.
    assert.equal(
      AutoMoviePhysicsSurfaceGap.sinksNoDeeper({ a: tiltedWay, b: floorWay, depth: 0, tolerance: TOLERANCE }),
      true,
    );
    let sinkF64Allocs: number = 0;
    (globalThis as { Float64Array: typeof Float64Array }).Float64Array = new Proxy(OrigFloat64, {
      construct(target, argArray, newTarget) {
        ++sinkF64Allocs;
        return Reflect.construct(target, argArray, newTarget);
      },
    });
    try {
      assert.equal(
        AutoMoviePhysicsSurfaceGap.sinksNoDeeper({ a: tiltedWay, b: floorWay, depth: 0, tolerance: TOLERANCE }),
        true,
      );
    } finally {
      (globalThis as { Float64Array: typeof Float64Array }).Float64Array = OrigFloat64;
    }
    assert.equal(sinkF64Allocs, 0, `sinksNoDeeper() allocated ${sinkF64Allocs} Float64Arrays`);

    // 3. prepareWay() reused across N=8 and 2N=16 partner boundMeeting() calls computes the way once
    //    (fewer Float64Array allocations than fresh prepareWay() per partner control).
    for (const count of [8, 16]) {
      const movingA = AutoMoviePhysicsSurfaceGap.prepareWay({
        from: put(sphereShape, [-1, 1.5, 0], 0),
        to: put(sphereShape, [1, 1.5, 0], 0.3),
      });
      const partners = Array.from({ length: count }, (_, i) =>
        AutoMoviePhysicsSurfaceGap.prepareWay({
          from: put(floorShape, [i * 5, 0, 0]),
          to: put(floorShape, [i * 5, 0, 0]),
        }),
      );
      let sharedAllocs: number = 0;
      (globalThis as { Float64Array: typeof Float64Array }).Float64Array = new Proxy(OrigFloat64, {
        construct(target, argArray, newTarget) {
          ++sharedAllocs;
          return Reflect.construct(target, argArray, newTarget);
        },
      });
      try {
        for (const p of partners) {
          assert.equal(
            AutoMoviePhysicsSurfaceGap.boundMeeting({ a: movingA, b: p, tolerance: TOLERANCE }),
            null,
          );
        }
      } finally {
        (globalThis as { Float64Array: typeof Float64Array }).Float64Array = OrigFloat64;
      }

      let freshAllocs: number = 0;
      (globalThis as { Float64Array: typeof Float64Array }).Float64Array = new Proxy(OrigFloat64, {
        construct(target, argArray, newTarget) {
          ++freshAllocs;
          return Reflect.construct(target, argArray, newTarget);
        },
      });
      try {
        for (const p of partners) {
          const freshA = AutoMoviePhysicsSurfaceGap.prepareWay({
            from: put(sphereShape, [-1, 1.5, 0], 0),
            to: put(sphereShape, [1, 1.5, 0], 0.3),
          });
          assert.equal(
            AutoMoviePhysicsSurfaceGap.boundMeeting({ a: freshA, b: p, tolerance: TOLERANCE }),
            null,
          );
        }
      } finally {
        (globalThis as { Float64Array: typeof Float64Array }).Float64Array = OrigFloat64;
      }
      assert.ok(
        sharedAllocs < freshAllocs,
        `N=${count}: shared prepareWay (${sharedAllocs}) must allocate fewer Float64Arrays than fresh (${freshAllocs})`,
      );
    }
  });
});
