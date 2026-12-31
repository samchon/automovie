import { AutoMovieGeometrySurfaceTreeOperations } from "@automovie/geometry";
import assert from "node:assert/strict";
import { describe, test, vi } from "vitest";

import type { ICrossingForm } from "../internal/surface-crossing/ICrossingForm";
import type { ICrossingShape } from "../internal/surface-crossing/ICrossingShape";
import type { ICrossingSurface } from "../internal/surface-crossing/ICrossingSurface";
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

/** An open sheet of square cells about the origin, whose height is told by the place. */
function sheet(
  cells: number,
  side: number,
  height: (x: number, z: number) => number,
): { positions: number[]; indices: number[]; closed: boolean } {
  const positions: number[] = [];
  const indices: number[] = [];
  const row: number = cells + 1;
  for (let i: number = 0; i < row; ++i)
    for (let j: number = 0; j < row; ++j) {
      const x: number = (i - cells / 2) * side;
      const z: number = (j - cells / 2) * side;
      positions.push(x, height(x, z), z);
      if (i === cells || j === cells) continue;
      const at: number = i * row + j;
      indices.push(at, at + 1, at + row, at + 1, at + row + 1, at + row);
    }
  return { positions, indices, closed: false };
}

/** The same shape, with a count of how often a number of its triangles was read. */
function watched(shape: Shape): { shape: Shape; reads: () => number } {
  const made: ICrossingShape = shape as ICrossingShape;
  const form: ICrossingForm = made.form();
  let reads: number = 0;
  const corner: Float64Array = new Proxy(form.tree.corner, {
    get: (target: Float64Array, key: string | symbol): unknown => {
      if (typeof key === "string" && /^\d+$/.test(key)) ++reads;
      return Reflect.get(target, key);
    },
  });
  const seen: ICrossingForm = { ...form, tree: { ...form.tree, corner } };
  const copy: ICrossingShape = { ...made, form: (): ICrossingForm => seen };
  return { shape: copy, reads: (): number => reads };
}

/** How often the inverse of the frame of a surface was worked out from now on. */
function inversions(surface: Surface): () => number {
  const { slot }: ICrossingSurface = surface as ICrossingSurface;
  let made: number = 0;
  let kept: Float64Array | null | undefined = slot.inverse;
  Object.defineProperty(slot, "inverse", {
    get: (): Float64Array | null | undefined => kept,
    set: (value: Float64Array | null | undefined): void => {
      ++made;
      kept = value;
    },
  });
  return (): number => made;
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

    test("asks only whether triangles cross, not where, whichever corner and surface come first", () => {
      const floor: readonly Point[] = [[0, 0, 0], [4, 0, 0], [0, 4, 0]];
      // Two of its edges go through the floor, at (1, 1, 0) and (1.25, 1, 0), and end off it.
      const spike: readonly Point[] = [[1, 1, 1], [1, 1, -1], [1.5, 1, -1]];
      const turned = (corners: readonly Point[], by: number): number[] =>
        [0, 1, 2].flatMap((i) => [...corners[(i + by) % 3]!]);
      const one = (positions: number[]): Shape =>
        make({ positions, indices: [0, 1, 2], closed: false });
      const Original = globalThis.BigInt;
      /** How many whole numbers a calculation makes, as an exact share of an edge needs them. */
      const wholes = (work: () => void): number => {
        let made: number = 0;
        (globalThis as { BigInt: typeof BigInt }).BigInt = new Proxy(Original, {
          apply(target, self, given) {
            ++made;
            return Reflect.apply(target, self, given);
          },
        });
        try {
          work();
        } finally {
          (globalThis as { BigInt: typeof BigInt }).BigInt = Original;
        }
        return made;
      };
      for (let i: number = 0; i < 3; ++i)
        for (let j: number = 0; j < 3; ++j) {
          const [low, high]: readonly number[][] = [turned(floor, i), turned(spike, j)];
          const [ground, thorn]: readonly Shape[] = [one(low!), one(high!)];
          const through: readonly Surface[] = [put(ground!, [0, 0, 0]), put(thorn!, [0, 0, 0])];
          // The box of the moved spike still reaches into that of the floor. Its upright edge
          // stands at (2.5, 2.5), and the nearest place of the floor is (2, 2, 0).
          const beside: Surface = put(thorn!, [1.5, 1.5, 0]);
          for (const [first, second] of [[0, 1], [1, 0]] as const) {
            const [a, b]: readonly Surface[] = [through[first]!, through[second]!];
            // The trees of both shapes are made by the first question.
            assert.equal(AutoMoviePhysicsSurfaceGap.prove({ a: a!, b: b! }), null);
            assert.equal(
              wholes(() => assert.equal(AutoMoviePhysicsSurfaceGap.prove({ a: a!, b: b! }), null)),
              0,
            );
            const [p, q]: readonly number[][] = first === 0 ? [low!, high!] : [high!, low!];
            assert.ok(
              wholes(() =>
                assert.equal(
                  AutoMovieGeometrySurfaceTreeOperations.crossTriangles(
                    p!, 0, q!, 0, new Float64Array(12),
                  ),
                  true,
                )) > 0,
            );
            const pair = first === 0 ? { a: a!, b: beside } : { a: beside, b: b! };
            near(AutoMoviePhysicsSurfaceGap.prove(pair)!.gap, Math.sqrt(0.5), 1e-12);
          }
        }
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
    // A proof is about the vertex error that it was made with.
    assert.equal(
      holds(a, AutoMoviePhysicsSurfaceCrossing.place({ shape, frame: frame([1.1, 0, 0]), error: 0.01 })),
      false,
    );
    assert.equal(holds(a, put(shape, [1.1, 0, 0])), true);
  });

  test("places beyond binary64 prove nothing, and an empty surface or an unlimited depth needs no proof", () => {
    const cube: Shape = make(boxes([[0, 0, 0], [1, 1, 1]]));
    const way = AutoMoviePhysicsSurfaceGap.prepareWay;
    const sinks = (a: Surface, b: Surface, depth: number): boolean =>
      AutoMoviePhysicsSurfaceGap.sinksNoDeeper({
        a: way(still(a)), b: way(still(b)), depth, tolerance: TOLERANCE,
      });
    // Its farther side would lie at 2.55e308 m.
    const over: Surface = put(cube, [1.7e308, 0, 0], 0, [1.7e308, 1, 1]);
    const rests: Surface = put(cube, [0, 0, 0]);
    const proof = AutoMoviePhysicsSurfaceGap.prove({ a: rests, b: put(cube, [2, 0, 0]) })!;
    assert.equal(AutoMoviePhysicsSurfaceGap.prove({ a: over, b: rests }), null);
    assert.equal(AutoMoviePhysicsSurfaceGap.holds({ proof, a: rests, b: over }), false);
    assert.deepEqual(meet(still(over), still(rests)), { from: 0, to: 1 });
    assert.equal(sinks(over, rests, 1), false);
    assert.equal(sinks(over, rests, Infinity), true);

    const none: Surface = put(make({ positions: [], indices: [], closed: false }), [0, 0, 0]);
    assert.equal(way(still(none)).unsure, 0);
    assert.equal(meet(still(none), still(rests)), null);
    assert.equal(sinks(none, rests, 0), true);

    // Two bodies at one place lie 1 m deep in each other.
    const same: Surface = put(cube, [0, 0, 0]);
    assert.equal(sinks(rests, same, 0.4), false);
    assert.equal(sinks(rests, same, Infinity), true);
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
          [{ ...a, from: a.to, to: a.from }, { ...b, from: b.to, to: b.from }],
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

    test("a pair that one carrier turns stands alike at both ends and may still meet between them", () => {
      const head: Shape = make(ball(0.12));
      const pupil: Shape = make(ball(0.005));
      const turn: number = Math.PI / 3;
      // The middles go straight, so half way they are nearer by the cosine of half the turn: 0.1126 m
      // for 0.13 m. The facets of both balls together reach 0.1229 m and more.
      for (const way of [0.13, 0.12]) {
        const a = { from: put(head, [0, 1.7, 0]), to: put(head, [1.2, 1.8, -0.8], turn) };
        const b = {
          from: put(pupil, [0, 1.7, way]),
          to: put(pupil, [1.2 + way * Math.sin(turn), 1.8, way * Math.cos(turn) - 0.8], turn),
        };
        assert.equal(apart(a, b), false);
        const { from, to } = meet(a, b)!;
        assert.ok(from <= 0.5 && to >= 0.5, `${from} to ${to}`);
      }
    });

    test("a pair about one pole keeps what it has, even a touch", () => {
      const head: Shape = make(ball(0.12));
      const pupil: Shape = make(ball(0.005));
      const turn: number = Math.PI / 3;
      // The offset lies along the pole, so the turn does not move the pupil against the head.
      const keeps = (off: number, extra: number = 0, error: number = 0): boolean => {
        const place = (origin: Point, angle: number): Surface =>
          AutoMoviePhysicsSurfaceCrossing.place({ shape: pupil, frame: frame(origin, angle), error });
        return apart(
          { from: put(head, [0, 1.7, 0]), to: put(head, [1.2, 1.8, -0.8], turn) },
          { from: place([0, 1.7 + off, 0], 0), to: place([1.2, 1.8 + off, -0.8], turn + extra) },
        );
      };
      assert.equal(keeps(0.125), true);
      assert.equal(keeps(0.12), true);
      // A point of the pupil lies less than 0.01 m from its middle, and at least 0.004 m at its girth.
      assert.equal(keeps(0.12, 0.0005), true);
      assert.equal(keeps(0.12, 0.01), false);
      // Both ends may be wrong by the error, so twice the error has to stay below the tolerance.
      assert.equal(keeps(0.12, 0, 4e-6), true);
      assert.equal(keeps(0.12, 0, 6e-6), false);
    });

    test("two bodies that change places by half a turn meet on the way", () => {
      const cube: Shape = make(boxes([[0, 0, 0], [1, 1, 1]]));
      const a = { from: put(cube, [-1, 0, 0]), to: put(cube, [1, 0, 0], Math.PI) };
      const b = { from: put(cube, [1, 0, 0]), to: put(cube, [-1, 0, 0], Math.PI) };
      assert.equal(apart(a, b), false);
      const { from, to } = meet(a, b)!;
      assert.ok(from <= 0.5 && to >= 0.5, `${from} to ${to}`);
    });

    test("a stated straying is charged to the gap of rigid, turning, resting and bent surfaces", () => {
      const cube: Shape = make(boxes([[0, 0, 0], [1, 1, 1]]));
      const rests: Surface = put(cube, [0, 0, 0]);
      // It goes by at 0.1 m.
      const passes = { from: put(cube, [-3, 1.1, 0]), to: put(cube, [3, 1.1, 0]) };
      for (const [one, other, expected] of [
        [0, 0, true], [0, 0.05, true], [0, 0.15, false], [0.04, 0.05, true], [0.05, 0.06, false],
      ] as const)
        assert.equal(
          apart({ ...still(rests), straying: one }, { ...passes, straying: other }),
          expected,
          `${one} and ${other}`,
        );
      assert.deepEqual(meet(still(rests), { ...passes, straying: Infinity }), { from: 0, to: 1 });

      // To stand still at both ends does not tell that a surface rested between them.
      const beside = (x: number, straying: number): boolean =>
        apart(still(rests), { ...still(put(cube, [x, 0, 0])), straying });
      assert.equal(beside(1.1, 0.05), true);
      assert.equal(beside(1.1, 0.15), false);
      // Surfaces that touch may move by the tolerance of 1e-5 m, of which each end takes the straying.
      assert.equal(beside(1, 4e-6), true);
      assert.equal(beside(1, 6e-6), false);

      // The tip comes to 0.55 m from the post. The straying is about the chord, which the tip leaves
      // by no more than an eighth of the squared turn, 0.31 m.
      const rod: Shape = make(boxes([[0, 0, 0], [2, 0.05, 0.05]]));
      const post: Surface = put(make(boxes([[0, 0, 0], [0.1, 0.1, 0.1]])), [0, 0, -1.6]);
      const sweeps = (straying: number): boolean =>
        apart(
          { from: put(rod, [0, 0, 0]), to: put(rod, [0, 0, 0], Math.PI / 2), straying },
          still(post),
        );
      assert.equal(sweeps(0), true);
      assert.equal(sweeps(0.1), true);
      assert.equal(sweeps(0.6), false);

      // The bent ball goes over the wall at 0.05 m and more.
      const stated = ball(0.1);
      const shape: Shape = make(stated);
      const wall: Surface = put(make(boxes([[0, 0, 0], [0.2, 0.2, 0.2]])), [0, 0, 0]);
      const bends = (straying: number): boolean =>
        apart(
          {
            from: bend(stated, shape, [-1, 0.25, 0]),
            to: bend(stated, shape, [1, 0.25, 0], [1.2, 0.9, 1.1]),
            straying,
          },
          still(wall),
        );
      assert.equal(bends(0), true);
      assert.equal(bends(0.02), true);
      assert.equal(bends(0.1), false);
    });

    test("a turn that is edited and undone is read as a fresh one against a shared way", () => {
      const rod = () => make(boxes([[0, 0, 0], [2, 0.05, 0.05]]));
      const post = () => still(put(make(boxes([[0, 0, 0], [0.1, 0.1, 0.1]])), [0.65, 0, -0.65]));
      const shape: Shape = rod();
      const shared = AutoMoviePhysicsSurfaceGap.prepareWay(post());
      const from: Surface = put(shape, [0, 0, 0]);
      for (const turn of [Math.PI / 2, 0.2, Math.PI / 2]) {
        const result = AutoMoviePhysicsSurfaceGap.boundMeeting({
          a: AutoMoviePhysicsSurfaceGap.prepareWay({ from, to: put(shape, [0, 0, 0], turn) }),
          b: shared,
          tolerance: TOLERANCE,
        });
        const fresh: Shape = rod();
        assert.deepEqual(
          result,
          meet({ from: put(fresh, [0, 0, 0]), to: put(fresh, [0, 0, 0], turn) }, post()),
        );
        assert.equal(result === null, turn === 0.2);
      }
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

    test("bent triangles that slide past each other in parallel planes are proven at a tenth of a micrometre", () => {
      // The unit vectors lie along the plane x + y + z = 0 and across it.
      const [u, v, n]: readonly Point[] = [
        [Math.SQRT1_2, -Math.SQRT1_2, 0],
        [1 / Math.sqrt(6), 1 / Math.sqrt(6), -2 / Math.sqrt(6)],
        [1 / Math.sqrt(3), 1 / Math.sqrt(3), 1 / Math.sqrt(3)],
      ];
      const place = (x: number, y: number, z: number): Point => [
        x * u![0] + y * v![0] + z * n![0],
        x * u![1] + y * v![1] + z * n![1],
        x * u![2] + y * v![2] + z * n![2],
      ];
      const stated = {
        positions: [...place(-0.5, -0.4, 0), ...place(0.5, -0.4, 0), ...place(0, 0.5, 0)],
        indices: [0, 1, 2],
        closed: false,
      };
      const shape: Shape = make(stated);
      const rests = still(bend(stated, shape, [0, 0, 0]));
      // Half way each edge lies on the same edge of the other triangle, but for the gap. A test of
      // these two edges ends at a micrometre, so only one direction for both triangles tells the gap.
      const slides = (before: number, after: number): boolean =>
        apart(rests, {
          from: bend(stated, shape, place(0, -0.2, before)),
          to: bend(stated, shape, place(0, 0.2, after)),
        });
      assert.equal(slides(1e-7, 1e-7), true);
      assert.equal(slides(0.01, 0.01), true);
      assert.equal(slides(0.01, -0.01), false);
    });

    test("asks corners and edges of bent triangles only where no one direction parts both", () => {
      /** Directions that are tried for one pair of triangles on ways that are known to be clear. */
      const tried = (corners: readonly [number[], number[]], from: Point, to: Point): number => {
        const [rests, passes] = corners.map((positions) => ({ positions, indices: [0, 1, 2], closed: false }));
        const [plate, chip]: readonly Shape[] = [make(rests!), make(passes!)];
        const query: AutoMoviePhysicsSurfaceGap.ITravel = {
          a: AutoMoviePhysicsSurfaceGap.prepareWay(still(bend(rests!, plate!, [0, 0, 0]))),
          b: AutoMoviePhysicsSurfaceGap.prepareWay({
            from: bend(passes!, chip!, from), to: bend(passes!, chip!, to),
          }),
          tolerance: TOLERANCE,
        };
        // What both ways keep is made by the first question.
        assert.equal(AutoMoviePhysicsSurfaceGap.boundMeeting(query), null);
        // Each direction takes one root, for its length.
        const roots = vi.spyOn(Math, "sqrt");
        try {
          assert.equal(AutoMoviePhysicsSurfaceGap.boundMeeting(query), null);
          return roots.mock.calls.length;
        } finally {
          roots.mockRestore();
        }
      };
      // Both lie across (1, 1, 1), so their boxes meet and their normal parts them all the way. The
      // three axes come before it. Even one extra feature test would take another root.
      const leaning: number[] = [0, 0, 0, 1, -1, 0, 0, 1, -1];
      const parted: number = tried([leaning, leaning], [-0.5, 0.75, 0.25], [0.75, -0.5, 0.25]);
      assert.equal(parted, 4);
      // This one goes round the edge at x = 0, first above the plate and then beside it. No axis,
      // normal or way between the middles has it on one side at both ends. The plate lies at
      // x + z <= 0 and the chip stays at x + z >= 0.3 throughout the translation.
      const round: number = tried(
        [[0, -4, 0, 0, 4, 0, -15, 0, 0], [0.1, 0, 0, -0.1, 0, 0.1, -0.1, 0, -0.1]],
        [-1, 0, 1.5], [1.5, 0, -1],
      );
      assert.ok(round >= 9 + 15, `${round}`);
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
    // A stated straying is taken off in place of that arc.
    const strays = (straying: number, depth: number, turn: number = 0): boolean =>
      AutoMoviePhysicsSurfaceGap.sinksNoDeeper({
        a: way({ from: put(shape, [-1, 0.25, 0]), to: put(shape, [1, 0.25, 0], turn), straying }),
        b: way(still(floor)),
        depth,
        tolerance: TOLERANCE,
      });
    assert.equal(strays(0, 0), true);
    assert.equal(strays(0, 0, 0.1), true);
    assert.equal(strays(0.01, 0), false);
    assert.equal(strays(0.01, 0.0101), true);
    assert.equal(strays(Infinity, 1), false);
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

    // Neither frame can be inverted, and the two plates still keep the 0.8 m between their planes.
    const flatB = AutoMoviePhysicsSurfaceCrossing.place({
      shape: inner,
      frame: [1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0.8, 0],
    });
    const flatPair = AutoMoviePhysicsSurfaceGap.prove({ a: flatA, b: flatB, least: 0.1 });
    assert.ok(flatPair !== null);
    assert.equal(flatPair.nested, false);
    near(flatPair.gap, 0.8, 1e-4);
    assert.equal(AutoMoviePhysicsSurfaceGap.prove({ a: flatA, b: flatB, least: 0.8001 }), null);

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

  test("holds a proof through a common contraction only while the errors of the vertices still fit in", () => {
    const shape: Shape = make(boxes([[0, 0, 0], [1, 1, 1]]));
    // Both shrink towards the origin. Their errors are metres of the world and stay as they are.
    const at = (x: number, size: number, error: number): Surface =>
      AutoMoviePhysicsSurfaceCrossing.place({
        shape, frame: frame([x * size, 0, 0], 0, [size, size, size]), error,
      });
    for (const [size, error, expected] of [
      // Of the gap of 0.5 m both errors leave 0.3 m.
      [1 / 2, 0.1, true],
      // The gap of 0.125 m is less than both errors.
      [1 / 8, 0.1, false],
      [1 / 8, 0, true],
      [1, 0.1, true],
    ] as const) {
      const proof = AutoMoviePhysicsSurfaceGap.prove({ a: at(0, 1, error), b: at(2, 1, error) });
      assert.ok(proof !== null);
      near(proof.gap, 1 - 2 * error, 1e-12);
      const [a, b] = [at(0, size, error), at(2, size, error)];
      assert.equal(AutoMoviePhysicsSurfaceGap.holds({ proof, a, b }), expected, `${size} and ${error}`);
      assert.equal(AutoMoviePhysicsSurfaceGap.prove({ a, b }) !== null, expected);
    }
  });

  test("inverts the frame of a surface once for all of its partners, also a flat one", () => {
    const shape: Shape = make(ball(1));
    for (const [sizes, height] of [[[1, 1, 1], 1.55], [[1, 0, 1], 0.95]] as const) {
      const body = (): Surface => put(shape, [0, 0, 0], 0, sizes);
      // The boxes overlap and the surfaces keep more than 0.05 m, so nesting is asked as well.
      const ask = (a: Surface, i: number): void => {
        const proof = AutoMoviePhysicsSurfaceGap.prove({
          a, b: put(shape, [1.55 + 0.01 * i, height, 0]), least: 0.05,
        });
        assert.equal(proof?.nested, false);
      };
      for (const partners of [8, 16]) {
        const shared: Surface = body();
        const once: () => number = inversions(shared);
        let fresh: number = 0;
        for (let i: number = 0; i < partners; ++i) {
          ask(shared, i);
          const other: Surface = body();
          const again: () => number = inversions(other);
          ask(other, i);
          fresh += again();
        }
        assert.equal(once(), 1);
        assert.equal(fresh, partners);
      }
    }
  });

  test("reads the triangles of a floor only near a body, however far the floor goes", () => {
    const small: Shape = make(boxes([[0, 0, 0], [0.2, 0.2, 0.2]]));
    const [c, s]: readonly [number, number] = [Math.cos(0.4), Math.sin(0.4)];
    // Both lean alike, and one far corner of the floor stands 1 m high. So the body lies within the
    // box of the floor, along the world and along the floor itself.
    const lean = (shape: Shape, along: number, above: number): Surface =>
      AutoMoviePhysicsSurfaceCrossing.place({
        shape, frame: [c, s, 0, -s, c, 0, 0, 0, 1, along * c - above * s, along * s + above * c, 0],
      });
    for (const cells of [16, 32]) {
      const floor = watched(make(sheet(cells, 0.25, (x, z) => (Math.min(x, z) === cells / 8 ? 1 : 0))));
      const ground: Surface = lean(floor.shape, 0, 0);
      // A walk without boxes reads nine numbers of the floor for each pair with the twelve triangles
      // of the body. This one may read 64 triangles near the body so often, for their box and again
      // for their places. That is a quarter of all for 16 cells and a sixteenth for 32.
      const all: number = 2 * cells * cells * 12 * 9;
      const few: number = 64 * 12 * 9 * 2;
      const check = (work: () => void): void => {
        const before: number = floor.reads();
        work();
        const reads: number = floor.reads() - before;
        assert.ok(reads > 0 && reads <= few, `${cells} cells: ${reads} of ${all}`);
      };

      const above: Surface = lean(small, 0, 0.15);
      for (const [a, b] of [[ground, above], [above, ground]] as const) {
        check((): void => {
          const proof = AutoMoviePhysicsSurfaceGap.prove({ a, b, least: 0.0499 });
          assert.ok(proof !== null && !proof.nested);
          assert.ok(proof.gap > 0.0499 && proof.gap <= 0.05 + 1e-12);
        });
        assert.equal(AutoMoviePhysicsSurfaceGap.prove({ a, b, least: 0.0501 }), null);
      }

      // On a way of 0.02 m one descent finds the 0.05 m that prove the whole time.
      const slides = (height: number): AutoMoviePhysicsSurfaceGap.IWayProps => ({
        from: lean(small, -0.01, height), to: lean(small, 0.01, height),
      });
      check((): void => assert.equal(meet(still(ground), slides(0.15)), null));
      check((): void => assert.equal(meet(slides(0.15), still(ground)), null));
      assert.notEqual(meet(still(ground), slides(0.09)), null);
    }
  });

  test("finds the lowest vertex of a dish without reading most of the others", () => {
    const [c, s]: readonly [number, number] = [Math.cos(0.1), Math.sin(0.1)];
    const floor: Surface = put(make(boxes([[0, -0.05, 0], [4, 0.1, 4]])), [0, 0, 0]);
    for (const [cells, part] of [[32, 2], [64, 4]] as const) {
      const stated = sheet(cells, 1 / cells, (x, z) => x * x + z * z);
      const dish = watched(make(stated));
      let lowest: number = Infinity;
      for (let i: number = 0; i < stated.positions.length; i += 3)
        lowest = Math.min(lowest, s * stated.positions[i]! + c * stated.positions[i + 1]!);
      // Its box alone reaches 0.05 m below the middle of the dish and decides nothing.
      const sinks = (low: number): boolean => {
        const surface: Surface = AutoMoviePhysicsSurfaceCrossing.place({
          shape: dish.shape, frame: [c, s, 0, -s, c, 0, 0, 0, 1, 0, -lowest - low, 0],
        });
        const way = AutoMoviePhysicsSurfaceGap.prepareWay;
        return AutoMoviePhysicsSurfaceGap.sinksNoDeeper({
          a: way(still(surface)), b: way(still(floor)), depth: 0, tolerance: TOLERANCE,
        });
      };
      // A scan reads three numbers of each vertex at both ends.
      const all: number = 2 * 3 * (cells + 1) * (cells + 1);
      for (const [low, expected] of [[0, true], [3 * TOLERANCE, false]] as const) {
        const before: number = dish.reads();
        assert.equal(sinks(low), expected);
        const reads: number = dish.reads() - before;
        assert.ok(reads > 0 && reads <= all / part, `${cells} cells: ${reads} of ${all}`);
      }
    }
  });
});
