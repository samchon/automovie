import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { IAutoMovieHeightRule, IAutoMovieQuaternion, IAutoMovieRigSolid, IAutoMovieRigSolidMesh, IAutoMovieRigidTransform, IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMoviePhysicsClearance } from "./AutoMoviePhysicsClearance";
import { AutoMoviePhysicsClearancePreparing } from "./AutoMoviePhysicsClearancePreparing";
import type { AutoMoviePhysicsClearanceProof } from "./AutoMoviePhysicsClearanceProof";
import { AutoMoviePhysicsClearanceReading } from "./AutoMoviePhysicsClearanceReading";

describe("The distance of solids at one pose", (): void => {
  const still: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };
  const at = (x: number, y: number, z: number, rotation: IAutoMovieQuaternion = still): IAutoMovieRigidTransform => ({ position: { x, y, z }, rotation });
  const ball = (radius: number, transform: IAutoMovieRigidTransform = at(0, 0, 0)): IAutoMovieRigSolid =>
    ({ kind: "sphere", id: "ball", material: "stone", radius, transform });
  const box = (x: number, y: number, z: number, transform: IAutoMovieRigidTransform = at(0, 0, 0)): IAutoMovieRigSolid =>
    ({ kind: "box", id: "box", material: "stone", halfExtents: { x, y, z }, transform });
  const rod = (radius: number, halfLength: number, transform: IAutoMovieRigidTransform = at(0, 0, 0)): IAutoMovieRigSolid =>
    ({ kind: "capsule", id: "rod", material: "stone", radius, halfLength, transform });
  const drum = (radius: number, halfLength: number): IAutoMovieRigSolid =>
    ({ kind: "cylinder", id: "drum", material: "stone", radius, halfLength, transform: at(0, 0, 0) });
  /** The six sides of a box as twelve triangles. */
  const shell = (x: number, y: number, z: number, closed: boolean = true): IAutoMovieRigSolidMesh => ({
    kind: "mesh", id: "shell", material: "stone", closed, transform: at(0, 0, 0),
    positions: Float64Array.from({ length: 24 }, (_, index) => [x, y, z][index % 3]! * ((index / 3) & (1 << (index % 3)) ? 1 : -1)),
    indices: Uint32Array.from([[0, 4, 6, 2], [1, 3, 7, 5], [0, 1, 5, 4], [2, 6, 7, 3], [0, 2, 3, 1], [4, 5, 7, 6]].flatMap(([a = 0, b = 0, c = 0, d = 0]) => [a, b, c, a, c, d])),
  });
  /** Ground 4 metres wide with a slope along x and a square hole of 1 metre around the origin. */
  const ground = (slopeX: number, rule: IAutoMovieHeightRule = { kind: "plane", originHeight: 0, slopeX, slopeZ: 0 }, depth?: number): IAutoMovieRigSolid => {
    const square = (half: number): readonly { x: number; z: number }[] => [{ x: -half, z: -half }, { x: half, z: -half }, { x: half, z: half }, { x: -half, z: half }];
    return {
      kind: "terrain", id: "ground", material: "earth",
      ground: { kind: "ground", spaceId: "field", surfaceId: "field", key: "field", rule, boundary: square(2), holes: [square(0.5)], ...(depth === undefined ? {} : { depth }) },
    };
  };
  /** Heights at every metre from -2 to 2 along both sides. */
  const grid = (height: (x: number, z: number) => number): IAutoMovieHeightRule => ({
    kind: "heightfield", originX: -2, originZ: -2, spacingX: 1, spacingZ: 1, columns: 5, rows: 5,
    samples: Array.from({ length: 25 }, (_, index) => height((index % 5) - 2, Math.floor(index / 5) - 2)),
  });
  const place = ({ position, rotation }: IAutoMovieRigidTransform): readonly number[] =>
    [position.x, position.y, position.z, rotation.x, rotation.y, rotation.z, rotation.w];
  const ask = (
    type: "apart" | "inside", a: readonly IAutoMovieRigSolid[], b: readonly IAutoMovieRigSolid[],
    placeA: IAutoMovieRigidTransform, placeB: IAutoMovieRigidTransform = at(0, 0, 0), near?: number,
  ): ReturnType<typeof AutoMoviePhysicsClearanceReading.read> => {
    const prepared = AutoMoviePhysicsClearancePreparing.prepare({ links: [{ parent: -1, line: null, solids: a }, { parent: -1, line: null, solids: b }] });
    assert.ok(prepared.success);
    const pair: AutoMoviePhysicsClearanceProof.IPair = { type, a: 0, b: 1, gap: 0 };
    return AutoMoviePhysicsClearanceReading.read({
      bodies: prepared.value, pairs: [pair], places: Float64Array.from([...place(placeA), ...place(placeB)]), ...(near === undefined ? {} : { near }),
    });
  };
  const read = (...args: Parameters<typeof ask>): AutoMoviePhysicsClearanceReading.IReading => {
    const answer = ask(...args);
    assert.ok(answer.success);
    const [first] = answer.value;
    assert.ok(first);
    return first;
  };
  const close = (value: number, expected: number, tolerance: number = 1e-9): void =>
    assert.ok(Math.abs(value - expected) <= tolerance, `${value} is not ${expected}`);
  const points = ({ x, y, z }: IAutoMovieVector3, ...expected: readonly [number, number, number]): void => {
    close(x, expected[0]);
    close(y, expected[1]);
    close(z, expected[2]);
  };
  const QUARTER: IAutoMovieQuaternion = { x: 0, y: 0, z: Math.SQRT1_2, w: Math.SQRT1_2 };

  test("preserves all signed readings across unit changes and repeated compound selections", (): void => {
    const faults: string[] = [];
    for (const exponent of [0, -545, -511, 515]) {
      const h: number = AutoMovieGeometryMath.pow(2, exponent);
      for (const span of [0, 17_179_869_184]) {
        const centres: number[] = span === 0 ? [0, 32, 1, 36] : [0, 3 * span, 1, 5 * span + 4];
        const prepared = AutoMoviePhysicsClearancePreparing.prepare({
          links: centres.map((_, i) => ({
            parent: -1, line: null,
            solids: (span === 0 || i % 2 === 0 ? [0] : [-span, span]).map((y, j) => ({
              ...ball(h / 64, at(0, y * h, 0)), id: `body-${i}-${j}`,
            })),
          })),
        });
        assert.ok(prepared.success);
        const places = Float64Array.from(centres.flatMap((y) => place(at(0, y * h, 0))));
        const pairs = [0, 1].flatMap((a) => [2, 3].map((b) => ({ type: "apart" as const, a, b, gap: 0 })));
        const props = { bodies: prepared.value, pairs };
        const direct = AutoMoviePhysicsClearanceReading.read({ ...props, places });
        const ready = AutoMoviePhysicsClearance.prepare(props);
        assert.ok(direct.success);
        assert.deepEqual(ready(places), direct);
        const selection = [3, 0, 1, 3, 2];
        assert.deepEqual(ready(places, undefined, selection), {
          ...direct, value: selection.map((i) => direct.value[i]!),
        });
        const reversed = AutoMoviePhysicsClearanceReading.read({
          ...props, places, pairs: pairs.map(({ a, b, ...rest }) => ({ ...rest, a: b, b: a })),
        });
        assert.ok(reversed.success);
        // Endpoints of the two closest cores in units of h. All centre
        // coordinates, radii and signed distances are binary fractions.
        const ends = span === 0
          ? [[0, 1], [0, 36], [32, 1], [32, 36]]
          : [[0, 1], [0, 4 * span + 4], [2 * span, 1], [4 * span, 4 * span + 4]];
        for (const [i, endpoints] of ends.entries()) {
          for (const reverse of [false, true]) {
            const a = endpoints[reverse ? 1 : 0]!;
            const b = endpoints[reverse ? 0 : 1]!;
            const normal: number = Math.sign(b - a);
            const expected: number = Math.abs(b - a) - 1 / 32;
            const result = (reverse ? reversed : direct).value[i]!;
            if (result.exact && Math.abs(result.distance / h - expected) <= 0 &&
              result.normal.y === normal && result.normal.x === 0 && result.normal.z === 0 &&
              Math.abs(result.pointA.y / h - (a + normal / 64)) <= 0 &&
              Math.abs(result.pointB.y / h - (b - normal / 64)) <= 0 &&
              result.pointA.x === 0 && result.pointA.z === 0 &&
              result.pointB.x === 0 && result.pointB.z === 0) continue;
            faults.push(`${exponent}/${span}/${i}/${reverse}: ${result.distance / h},${result.exact},${result.normal.y}`);
          }
        }
        assert.deepEqual(ready(places), direct);
      }
    }
    assert.deepEqual(faults, []);
  });

  test("preserves a representable clearance when its world witnesses round together", (): void => {
    const offset: number = 18_014_398_509_481_984;
    const faults: string[] = [];
    for (const local of [0, offset]) {
      for (const origin of [0, offset]) {
        const turn: IAutoMovieQuaternion = local === 0 ? still : { x: 0, y: 0, z: 0.6, w: 0.8 };
        const first = at(origin - 0.28 * local, -0.96 * local, 0, turn);
        const second = at(first.position.x + 4, first.position.y, 0, turn);
        const a = [ball(1.5, at(local, 0, 0))];
        const b = [ball(1, at(local, 0, 0))];
        for (const reverse of [false, true]) {
          for (const near of [undefined, 2]) {
            const result = reverse
              ? read("apart", b, a, second, first, near)
              : read("apart", a, b, first, second, near);
            // The four-metre translation is unchanged by the common turn.
            // Allow its twelve quaternion and projection roundings.
            if (result.exact && Math.abs(result.distance - 1.5) <= 12 * Number.EPSILON &&
              Math.abs(result.normal.x - (reverse ? -1 : 1)) <= 12 * Number.EPSILON &&
              Math.abs(result.normal.y) <= 12 * Number.EPSILON &&
              Math.abs(result.normal.z) <= 12 * Number.EPSILON) continue;
            faults.push(`${local}/${origin}/${reverse}/${near}: ${result.distance},${result.exact},${result.normal.x},${result.normal.y}`);
          }
        }
      }
    }
    assert.deepEqual(faults, []);
  });

  test("apart and overlapping, the direction leads from one to the other", (): void => {
    for (const [x, distance] of [[0.5, 0.2], [0.25, -0.05]] as const) {
      const reading = read("apart", [ball(0.1)], [ball(0.2)], at(0, 0, 0), at(x, 0, 0));
      close(reading.distance, distance);
      assert.ok(reading.exact);
      close(reading.normal.x, 1);
      close(reading.pointA.x, 0.1);
      close(reading.pointB.x, x - 0.2);
    }
  });

  test("inside another one, what is left to the wall counts", (): void => {
    close(read("inside", [ball(0.1)], [ball(0.3)], at(0.05, 0, 0)).distance, 0.15);
    // A drum of radius 0.3 and length 0.8: the side is nearer first, then the end.
    for (const [x, y, distance, normal] of [[0.1, 0, 0.1, "x"], [0, 0.25, 0.05, "y"], [0, 0.35, -0.05, "y"]] as const) {
      const reading = read("inside", [ball(0.1)], [drum(0.3, 0.4)], at(x, y, 0));
      close(reading.distance, distance);
      close(reading.normal[normal], 1);
    }
    // The corner of a box counts, not its side.
    close(read("inside", [box(0.1, 0.1, 0.1)], [rod(0.3, 0.2)], at(0, 0, 0)).distance, 0.3 - 0.1 * Math.SQRT2);
  });

  test("several solids of a wall hold only what one of them holds alone", (): void => {
    const wall = [box(1, 1, 1, at(-0.5, 0, 0)), box(1, 1, 1, at(0.5, 0, 0))];
    const alone = read("inside", [ball(0.1)], wall, at(1, 0, 0));
    close(alone.distance, 0.4);
    assert.equal(alone.exact, false);
  });

  test("a rod before a wall, straight and turned", (): void => {
    // A rod of radius 0.05 and half length 0.2 along y, and a wall whose face is at x = 1.
    const wall = [box(0.1, 2, 2, at(1.1, 0, 0))];
    close(read("apart", [rod(0.05, 0.2)], wall, at(0.5, 0, 0)).distance, 0.45);
    const turned = read("apart", [rod(0.05, 0.2)], wall, at(0.5, 0.3, 0, QUARTER));
    close(turned.distance, 0.25);
    points(turned.pointA, 0.75, 0.3, 0);
    points(turned.pointB, 1, 0.3, 0);
    // Deep in the wall it gets out by the way it came.
    const deep = read("apart", [rod(0.05, 0.2)], wall, at(1.02, 0, 0));
    close(deep.distance, -0.07);
    close(deep.normal.x, 1);
  });

  test("a drum is never read as further than it is", (): void => {
    for (let index: number = 0; index < 40; index += 1) {
      const angle: number = (2 * Math.PI * index) / 40 + 0.01;
      const { distance } = read("apart", [ball(0.05)], [drum(0.3, 0.4)], at(0.6 * Math.cos(angle), 0.1, 0.6 * Math.sin(angle)));
      assert.ok(distance <= 0.25 + 1e-12 && distance >= 0.25 - 0.3 * 0.00121);
    }
  });

  test("a box and its six sides as triangles give the same distance", (): void => {
    for (const other of [ball(0.1), rod(0.05, 0.1), box(0.1, 0.05, 0.2)])
      for (const where of [at(0.6, 0.1, 0.05), at(0.45, 0.4, -0.3, QUARTER), at(-0.5, -0.5, -0.6)]) {
        const [solid, surface] = [read("apart", [other], [box(0.2, 0.2, 0.2)], where), read("apart", [other], [shell(0.2, 0.2, 0.2)], where)];
        assert.ok(solid.distance > 0, `${other.kind} against the box gave ${solid.distance} m`);
        assert.ok(surface.exact, `${other.kind} against the mesh gave [${surface.near}, ${surface.far}] m`);
        close(surface.distance, solid.distance);
        const back = read("apart", [shell(0.2, 0.2, 0.2)], [other], at(0, 0, 0), where);
        close(back.distance, solid.distance);
        close(back.normal.x, -surface.normal.x);
      }
    close(read("inside", [box(0.05, 0.05, 0.05)], [shell(0.2, 0.2, 0.2)], at(0.05, 0, 0)).distance, 0.1);
    close(read("apart", [shell(0.1, 0.1, 0.1)], [shell(0.2, 0.2, 0.2)], at(0.5, 0, 0)).distance, 0.2);
  });

  test("a round solid is told how deep it lies in a surface", (): void => {
    // The middle 0.03 out of the side, then 0.05 within it.
    for (const [x, distance] of [[0.23, -0.07], [0.15, -0.15]] as const) {
      const reading = read("apart", [ball(0.1)], [shell(0.2, 0.2, 0.2)], at(x, 0.01, 0.02));
      close(reading.distance, distance);
      assert.ok(reading.exact);
      close(reading.normal.x, -1);
      points(reading.pointB, 0.2, 0.01, 0.02);
    }
  });

  test("a surface that is cut by a flat solid tells its depth", (): void => {
    // A box that pokes 0.05 into the side: its corners there are 0.05 deep, and by 0.05 it is out.
    const reading = read("apart", [box(0.1, 0.1, 0.1)], [shell(0.2, 0.2, 0.2)], at(0.25, 0, 0));
    close(reading.distance, -0.05);
    assert.ok(reading.exact);
    close(reading.normal.x, -1);
    // The same against the wall around it.
    const within = read("inside", [box(0.1, 0.1, 0.1)], [shell(0.2, 0.2, 0.2)], at(0.13, 0, 0));
    close(within.distance, -0.03);
    assert.ok(within.exact);
    // A small shell within a large one, whichever is asked first.
    for (const [a, b] of [[0.05, 0.2], [0.2, 0.05]] as const)
      assert.ok(read("apart", [shell(a, a, a)], [shell(b, b, b)], at(0.02, 0, 0)).distance < -0.1);
  });

  test("an open surface has no inside", (): void => {
    close(read("apart", [ball(0.02)], [shell(0.2, 0.2, 0.2, false)], at(0, 0, 0)).distance, 0.18);
    const answer = ask("inside", [ball(0.02)], [shell(0.2, 0.2, 0.2, false)], at(0, 0, 0));
    assert.ok(!answer.success);
    assert.equal(answer.errors[0]?.kind, "unsupported");
    assert.match(answer.errors[0]?.reason ?? "", /shell/);
  });

  test("a ground is solid below its face, and nothing is in its hole", (): void => {
    const slope: number = 0.75;
    const steep: number = Math.hypot(slope, 1);
    // Over the face, below it, and over the slope with a box whose lower corner counts.
    close(read("apart", [ball(0.1)], [ground(slope)], at(1, 1.75, 0)).distance, 1 / steep - 0.1);
    close(read("apart", [ball(0.1)], [ground(slope)], at(1, 0.55, 0)).distance, -0.2 / steep - 0.1);
    close(read("apart", [box(0.1, 0.1, 0.1)], [ground(slope)], at(1, 1.75, 0)).distance, (1 - 0.1 - 0.1 * slope) / steep);
    // In the middle of the hole the four walls are 0.5 away.
    const hole = read("apart", [ball(0.1)], [ground(0)], at(0.1, -1, 0));
    close(hole.distance, 0.3);
    points(hole.normal, 1, 0, 0);
    // Beside the outer wall, and above the rim of the hole.
    close(read("apart", [ball(0.1)], [ground(0)], at(2.5, -1, 0)).distance, 0.4);
    close(read("apart", [ball(0.1)], [ground(0)], at(0.1, 0.3, 0)).distance, 0.4);
    const turned = read("apart", [ground(0)], [ball(0.1)], at(0, 0, 0), at(1, 1, 0));
    close(turned.distance, 0.9);
    close(turned.normal.y, 1);
  });

  test("heights that lie on a plane give the same ground as the plane", (): void => {
    const slope: number = 0.75;
    const [plane, heights] = [ground(slope), ground(slope, grid((x) => slope * x))];
    for (const solid of [ball(0.1), box(0.1, 0.1, 0.1)])
      for (const where of [at(1, 1.75, 0), at(1, 0.74, 0.2), at(0.1, -1, 0), at(2.5, -1, 0), at(0.1, 0.3, 0)]) {
        const [flat, relief] = [read("apart", [solid], [plane], where), read("apart", [solid], [heights], where)];
        close(relief.distance, flat.distance);
        assert.ok(relief.exact);
      }
    const back = read("apart", [heights], [ball(0.1)], at(0, 0, 0), at(1, 1.75, 0));
    close(back.distance, 1 / Math.hypot(slope, 1) - 0.1);
    assert.ok(back.normal.y > 0);
  });

  test("a capsule over waves has the minimum distance to the ground segments", (): void => {
    const { sin, cos, hypot } = AutoMovieGeometryMath;
    const [radius, half, cell]: readonly [number, number, number] = [0.1, 0.4, 0.1];
    const wave = (x: number): number => 0.3 * sin(Math.PI * x);
    const ripples = ground(0, {
      kind: "heightfield", originX: -2, originZ: -2, spacingX: cell, spacingZ: 4, columns: 41, rows: 2,
      samples: Array.from({ length: 82 }, (_, index) => wave(cell * (index % 41) - 2)),
    });
    // The heights between two samples lie on a straight line. Everything stays the same along z, so the nearest place is in the plane of the capsule.
    type Point = readonly [number, number];
    const points = Array.from({ length: 41 }, (_, i): Point => [cell * i - 2, wave(cell * i - 2)]);
    const distance = ([x, y]: Point, [a, b]: Point, [c, d]: Point): number => {
      const dx = c - a, dy = d - b;
      const t = Math.max(0, Math.min(1, ((x - a) * dx + (y - b) * dy) / (dx * dx + dy * dy)));
      return hypot(x - a - t * dx, y - b - t * dy);
    };
    const cross = (a: Point, b: Point, c: Point): number =>
      (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
    for (const [x, y, lean] of [[1.25, 0.5, 80], [1.2, 0.6, 30], [1.35, 0.35, 100], [-1.3, 0.8, 90]] as const) {
      const turn: number = (lean * Math.PI) / 180;
      const reading = read("apart", [rod(radius, half)], [ripples], at(x, y, 1, { x: 0, y: 0, z: sin(turn / 2), w: cos(turn / 2) }));
      const dx = half * sin(turn), dy = half * cos(turn);
      const a: Point = [x - dx, y + dy], b: Point = [x + dx, y - dy];
      let nearest = Infinity;
      for (let i = 1; i < points.length; ++i) {
        const c = points[i - 1]!, d = points[i]!;
        // A strict crossing lies inside both segments. Otherwise a nearest
        // point is an endpoint, including collinear and touching segments.
        if (cross(a, b, c) * cross(a, b, d) < 0 && cross(c, d, a) * cross(c, d, b) < 0) {
          nearest = 0;
          break;
        }
        nearest = Math.min(nearest, distance(a, c, d), distance(b, c, d), distance(c, a, b), distance(d, a, b));
      }
      close(reading.distance, nearest - radius, 0.001);
    }
  });

  test("a ground goes on below as far as anything lies", (): void => {
    const heights = ground(0, grid(() => 0));
    // In the hole and beside the outer wall, then within the ground, where the wall of the hole is nearest.
    close(read("apart", [ball(0.1)], [heights], at(0.1, -30, 0)).distance, 0.3);
    close(read("apart", [ball(0.1)], [heights], at(2.5, -3000, 0)).distance, 0.4);
    close(read("apart", [ball(0.1)], [heights], at(1, -30, 0)).distance, -0.6);
  });

  test("a ground of a stated depth ends there, so that a solid stands free below it", (): void => {
    const slope: number = 0.75;
    const steep: number = Math.hypot(slope, 1);
    for (const rule of [undefined, grid((x) => slope * x)])
      for (const depth of [0, 0.2]) {
        const deck = ground(slope, rule, depth);
        // Its face at x = 1 is at 0.75, and its underside lies lower by the depth.
        close(read("apart", [ball(0.1)], [deck], at(1, 1.75, 0)).distance, 1 / steep - 0.1);
        const below = read("apart", [ball(0.1)], [deck], at(1, 0.25 - depth, 0));
        close(below.distance, 0.5 / steep - 0.1);
        assert.ok(below.normal.y > 0);
        // Far below it, wherever the link that carries it is said to be.
        assert.ok(read("apart", [ball(0.1)], [deck], at(1, -30, 0), at(7, 8, 9, QUARTER)).distance > 25);
      }
    // In a flat deck of 0.2 a crumb is in it, and a box that rests on it by a millimetre is told so.
    close(read("apart", [ball(0.01)], [ground(0, undefined, 0.2)], at(1.2, -0.05, 0)).distance, -0.06);
    close(read("apart", [box(0.3, 0.1, 0.3)], [ground(0, undefined, 0.2)], at(1.2, 0.099, 0.4)).distance, -0.001);
  });

  test("a flat solid that rests in the ground by a millimetre is told so, wherever the link of the ground is", (): void => {
    const reading = read("apart", [box(0.3, 0.1, 0.3)], [ground(0, grid(() => 0))], at(1.2, 0.099, 0.4), at(7, 8, 9, QUARTER));
    close(reading.distance, -0.001);
    assert.ok(reading.exact);
    close(reading.normal.y, -1);
  });

  test("a ground whose triangles leave its rule does not claim to be exact", (): void => {
    // One corner of a cell stands 0.04 higher, so the triangles are off by up to 0.01.
    const bent = read("apart", [ball(0.1)], [ground(0, grid((x, z) => x === 1 && z === 1 ? 0.04 : 0))], at(1.5, 5, 1.5));
    assert.equal(bent.exact, false);
    assert.ok(bent.distance <= 4.9 && bent.distance >= 4.86);
    const graded = read("apart", [ball(0.1)], [ground(0.5, {
      kind: "graded", extent: { x: -2, z: -2, width: 4, depth: 4 }, relief: { kind: "plane", originHeight: 0, slopeX: 0.5, slopeZ: 0 }, beds: [], tolerance: 0.01,
    })], at(1, 1.5, 0));
    assert.equal(graded.exact, false);
    close(graded.distance, 1 / Math.hypot(0.5, 1) - 0.1, 0.01);
  });

  test("moving along the direction adds to the distance one for one", (): void => {
    const step: number = 1e-6;
    for (const [type, a, b, where] of [
      ["apart", rod(0.05, 0.2), box(0.3, 0.2, 0.1), at(0.5, 0.4, 0.3, QUARTER)], ["apart", rod(0.05, 0.2), box(0.3, 0.2, 0.1), at(0.2, 0.2, 0.05)],
      ["apart", ball(0.1), shell(0.2, 0.2, 0.2), at(0.25, 0.25, 0.25)], ["inside", ball(0.1), drum(0.4, 0.3), at(0.1, 0.05, 0.1)], ["apart", ball(0.1), ground(0.3), at(1, 0.6, 0.4)],
    ] as const) {
      const first = read(type, [a], [b], where);
      const { x, y, z } = where.position;
      const { normal } = first;
      const second = read(type, [a], [b], at(x - step * normal.x, y - step * normal.y, z - step * normal.z, where.rotation));
      close((second.distance - first.distance) / step, 1, 1e-4);
    }
  });

  test("lengths a hundred times as large and as small give the same reading", (): void => {
    const [one, ...others] = [1, 0.01, 100].map((scale) =>
      read("apart", [rod(0.05 * scale, 0.2 * scale)], [shell(0.3 * scale, 0.2 * scale, 0.1 * scale)], at(0.4 * scale, 0.3 * scale, 0.2 * scale, QUARTER)).distance / scale);
    assert.ok(one !== undefined && one > 0);
    for (const other of others) close(other, one);
  });

  test("single convex readings keep the rounded gap and both bounds across a strict cutoff", () => {
    const prepared = AutoMoviePhysicsClearancePreparing.prepare({
      links: [ball(0.5), box(0.5, 2, 1)].map((solid) => ({
        parent: -1, line: null, solids: [solid],
      })),
    });
    assert.ok(prepared.success);
    const pairs = [
      { type: "apart", a: 0, b: 1, gap: 0 },
      { type: "apart", a: 1, b: 0, gap: 0 },
    ] as const;
    const props = { bodies: prepared.value, pairs };
    const preparedRead = AutoMoviePhysicsClearance.prepare(props);
    const places = Float64Array.of(0, 0, 0, 0, 0, 0, 1, 2, 0, 0, 0, 0, 0, 1);
    // The gap is 1 + shift. Both endpoints round to 1, including the
    // halfway case just below it, but only the smaller gap passes 1.
    const step: number = Number.EPSILON / 4;
    for (const shift of [step, -step, 0, step]) {
      places[0] = -shift;
      for (const near of [undefined, 1.5, 1]) {
        const answer = preparedRead(places, near);
        assert.ok(answer.success);
        assert.deepEqual(answer, AutoMoviePhysicsClearanceReading.read({
          ...props, places, ...(near !== undefined && { near }),
        }));
        for (const [index, row] of answer.value.entries()) {
          assert.equal(row.near, shift < 0 ? 1 - 2 * step : 1);
          assert.equal(row.far, shift > 0 ? 1 + 4 * step : 1);
          assert.equal(row.distance, 1);
          const admitted = near !== 1 || shift < 0;
          assert.equal(row.exact, admitted);
          if (admitted) {
            assert.equal(row.normal.x, index === 0 ? 1 : -1);
            assert.equal(row.pointA.x, index === 0 ? 0.5 - shift : 1.5);
            assert.equal(row.pointB.x, index === 0 ? 1.5 : 0.5 - shift);
          }
          assert.deepEqual(row.residual, admitted && shift !== 0 ? { near: shift, far: shift } : undefined);
        }
      }
    }
  });

  test("of two equal ones the first solid counts, and far ones may be given by their balls", (): void => {
    const [left, right] = [ball(0.1, at(0, 0.3, 0)), ball(0.1, at(0, -0.3, 0))];
    assert.ok(read("apart", [left, right], [ball(0.1)], at(-1, 0, 0)).pointA.y > 0);
    assert.ok(read("apart", [right, left], [ball(0.1)], at(-1, 0, 0)).pointA.y < 0);
    const far = read("apart", [box(0.1, 0.1, 0.1)], [ball(0.1)], at(-3, 0, 0), at(0, 0, 0), 0.5);
    assert.equal(far.exact, false);
    assert.ok(far.distance > 0.5 && far.distance <= 2.8);
    assert.equal(read("apart", [box(0.1, 0.1, 0.1)], [ball(0.1)], at(-0.5, 0, 0), at(0, 0, 0), 0.5).exact, true);
  });

  test("a link without a solid and a wrong number are told with their pair, and the others are read", (): void => {
    const bare = ask("apart", [], [ball(0.1)], at(0, 0, 0));
    assert.ok(!bare.success);
    assert.equal(bare.errors[0]?.kind, "missing");
    assert.deepEqual(bare.errors[0]?.segments, ["pairs", 0, "a"]);
    const prepared = AutoMoviePhysicsClearancePreparing.prepare({ links: [{ parent: -1, line: null, solids: [ball(0.1)] }, { parent: -1, line: null, solids: [ball(0.2)] }] });
    assert.ok(prepared.success);
    const places: Float64Array = Float64Array.from([...place(at(0, 0, 0)), ...place(at(1, 0, 0))]);
    const wrong = AutoMoviePhysicsClearanceReading.read({ bodies: prepared.value, pairs: [{ type: "apart", a: 0, b: 3, gap: 0 }, { type: "apart", a: 0, b: 1, gap: 0 }], places });
    assert.ok(!wrong.success);
    assert.deepEqual(wrong.errors.map(({ kind, segments }) => [kind, segments]), [["reference", ["pairs", 0, "b"]]]);
    assert.equal(wrong.value[0], null);
    close(wrong.value[1]?.distance ?? 0, 0.7);
    // Places for one link of two leave the pair without a reading.
    const short = AutoMoviePhysicsClearanceReading.read({ bodies: prepared.value, pairs: [{ type: "apart", a: 0, b: 1, gap: 0 }], places: places.slice(0, 7) });
    assert.deepEqual([short.success, short.value], [false, [null]]);
    // A distance to stay beyond cannot be below 0.
    const badNear = AutoMoviePhysicsClearanceReading.read({ bodies: prepared.value, pairs: [{ type: "apart", a: 0, b: 1, gap: 0 }], places, near: -0.1 });
    assert.ok(!badNear.success);
    assert.deepEqual(badNear.errors.map(({ kind, segments, value }) => [kind, segments, value]), [["range", ["near"], -0.1]]);
  });

  test("preserves A->B->A and permutation parity across batched mixed pairs, pair reversal witness swap, and pruned far bounds", (): void => {
    const prepared = AutoMoviePhysicsClearancePreparing.prepare({
      links: [
        { parent: -1, line: null, solids: [ball(0.1)] }, // 0: small ball
        { parent: -1, line: null, solids: [ball(0.3)] }, // 1: large ball
        { parent: -1, line: null, solids: [ground(0)] }, // 2: ground with infinite radius
        { parent: -1, line: null, solids: [box(0.2, 0.2, 0.2)] }, // 3: box
        { parent: -1, line: null, solids: [] }, // 4: missing solid link
        { parent: -1, line: null, solids: [ball(0.2)] }, // 5: far ball
      ],
    });
    assert.ok(prepared.success);
    const places = Float64Array.from([
      ...place(at(0, 0.5, 0)), // 0
      ...place(at(0.1, 0.5, 0)), // 1 (overlaps 0 by 0.3, also contains 0)
      ...place(at(0, 0, 0)), // 2 (ground y = 0)
      ...place(at(0.6, 0.5, 0)), // 3 (apart from 0 by 0.3)
      ...place(at(0, 0, 0)), // 4 (empty)
      ...place(at(10, 0.5, 0)), // 5 (far from 0 by 9.7)
    ]);
    const mixedPairs: readonly AutoMoviePhysicsClearanceProof.IPair[] = [
      { type: "apart", a: 0, b: 5, gap: 0 }, // far bounding-ball exit
      { type: "inside", a: 0, b: 1, gap: 0 }, // inside
      { type: "apart", a: 0, b: 2, gap: 0 }, // ground with infinite radius
      { type: "apart", a: 0, b: 3, gap: 0 }, // exact apart
      { type: "apart", a: 0, b: 4, gap: 0 }, // missing solid
      { type: "apart", a: 0, b: 1, gap: 0 }, // exact overlapping
    ];

    const isolated = mixedPairs.map((pair) =>
      AutoMoviePhysicsClearanceReading.read({ bodies: prepared.value, pairs: [pair], places, near: 0.5 }),
    );
    const batch1 = AutoMoviePhysicsClearanceReading.read({ bodies: prepared.value, pairs: mixedPairs, places, near: 0.5 });
    const reversedPairs = [...mixedPairs].reverse();
    const batchRev = AutoMoviePhysicsClearanceReading.read({ bodies: prepared.value, pairs: reversedPairs, places, near: 0.5 });
    const batch2 = AutoMoviePhysicsClearanceReading.read({ bodies: prepared.value, pairs: mixedPairs, places, near: 0.5 });

    assert.deepEqual(batch2.value, batch1.value, "A -> B -> A batch parity");
    for (let i: number = 0; i < mixedPairs.length; ++i) {
      assert.deepEqual(batch1.value[i], isolated[i]!.value[0], `batch item ${i} matches isolated reading`);
      assert.deepEqual(batchRev.value[mixedPairs.length - 1 - i], isolated[i]!.value[0], `reversed batch item ${i} matches isolated`);
    }

    // Pair reversal for exact unique apart witnesses: swap pointA/pointB, negate normal, unit normal, (pointB - pointA) · normal = distance.
    const ab = read("apart", [ball(0.1)], [box(0.2, 0.2, 0.2)], at(0, 0.5, 0), at(0.6, 0.5, 0));
    const ba = read("apart", [box(0.2, 0.2, 0.2)], [ball(0.1)], at(0.6, 0.5, 0), at(0, 0.5, 0));
    assert.equal(ab.exact, true);
    assert.equal(ba.exact, true);
    close(ab.distance, ba.distance);
    close(Math.hypot(ab.normal.x, ab.normal.y, ab.normal.z), 1);
    close(ab.normal.x, -ba.normal.x);
    close(ab.normal.y, -ba.normal.y);
    close(ab.normal.z, -ba.normal.z);
    points(ab.pointA, ba.pointB.x, ba.pointB.y, ba.pointB.z);
    points(ab.pointB, ba.pointA.x, ba.pointA.y, ba.pointA.z);
    const proj: number =
      (ab.pointB.x - ab.pointA.x) * ab.normal.x +
      (ab.pointB.y - ab.pointA.y) * ab.normal.y +
      (ab.pointB.z - ab.pointA.z) * ab.normal.z;
    close(proj, ab.distance);

    // Pruned far pair bound satisfies exact >= bound >= gap + near.
    const exactFar = read("apart", [box(0.1, 0.1, 0.1)], [ball(0.1)], at(-3, 0, 0), at(0, 0, 0));
    const prunedFar = read("apart", [box(0.1, 0.1, 0.1)], [ball(0.1)], at(-3, 0, 0), at(0, 0, 0), 0.5);
    assert.equal(prunedFar.exact, false);
    assert.ok(prunedFar.distance <= exactFar.distance + 1e-12 && prunedFar.distance >= 0.5);
  });

  test("prunes far pairs under near cutoff and skips unused validCache Maps at N=8 and 2N=16", (): void => {
    const OrigMap = globalThis.Map;
    for (const count of [8, 16]) {
      const prepared = AutoMoviePhysicsClearancePreparing.prepare({
        links: [
          { parent: -1, line: null, solids: [box(0.1, 0.1, 0.1)] },
          ...Array.from({ length: count }, () => ({
            parent: -1,
            line: null,
            solids: [box(0.1, 0.1, 0.1)],
          })),
        ],
      });
      assert.ok(prepared.success);
      let vertexReads: number = 0;
      const visited = new Set<number>();
      const trackedCores = prepared.value.cores.map((linkCores, linkIdx) =>
        linkIdx === 0
          ? linkCores
          : linkCores.map((core) =>
              core === null
                ? null
                : new Proxy(core, {
                    get(target, key, receiver) {
                      // Projection reads the original coordinates. The
                      // support search uses the transformed vertices.
                      const value: unknown = Reflect.get(target, key, receiver);
                      if (value !== undefined && (key === "vertices" || key === "source" ||
                        key === "corners" || key === "offsets")) {
                        ++vertexReads;
                        visited.add(linkIdx);
                      }
                      return value;
                    },
                  }),
            ),
      );
      const trackedBodies: AutoMoviePhysicsClearancePreparing.IPrepared = {
        ...prepared.value,
        cores: trackedCores,
      };
      const places = new Float64Array(7 * (count + 1));
      places[6] = 1;
      for (let i: number = 1; i <= count; ++i) {
        const base: number = 7 * i;
        places[base] = 5 + i;
        places[base + 6] = 1;
      }
      const pairs: readonly AutoMoviePhysicsClearanceProof.IPair[] = Array.from(
        { length: count },
        (_, i) => ({ type: "apart", a: 0, b: i + 1, gap: 0 }),
      );

      let mapAllocs: number = 0;
      (globalThis as { Map: typeof Map }).Map = new Proxy(OrigMap, {
        construct(target, argArray, newTarget) {
          ++mapAllocs;
          return Reflect.construct(target, argArray, newTarget);
        },
      });
      let pruned: ReturnType<typeof AutoMoviePhysicsClearanceReading.read>;
      try {
        pruned = AutoMoviePhysicsClearanceReading.read({
          bodies: trackedBodies,
          pairs,
          places,
          near: 0.25,
        });
      } finally {
        (globalThis as { Map: typeof Map }).Map = OrigMap;
      }
      assert.equal(pruned.success, true);
      assert.equal(mapAllocs, 0, `N=${count}: one-shot read must not allocate unused validCache Map`);
      const prunedReads: number = vertexReads;
      assert.equal(prunedReads, 0, `N=${count}: near cutoff must prune all distant boxes with 0 vertex reads`);

      // Control without near cutoff reads every pair in full.
      const full = AutoMoviePhysicsClearanceReading.read({
        bodies: trackedBodies,
        pairs,
        places,
      });
      assert.equal(full.success, true);
      assert.equal(visited.size, count);
      assert.ok(
        vertexReads > prunedReads,
        `N=${count}: unpruned control (${vertexReads}) must exceed pruned vertex reads (${prunedReads})`,
      );
    }
  });
});
