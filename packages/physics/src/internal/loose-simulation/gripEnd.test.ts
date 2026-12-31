import { AutoMovieGeometryLooseSiteOperations, AutoMovieGeometryQuaternion, AutoMovieGeometryVector3 } from "@automovie/geometry";
import type { IAutoMovieRigidTransform, IAutoMovieRigLooseCord, IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { createFindingReport } from "../findings/createFindingReport";
import { FRAME } from "../influence/FRAME";
import { writeStillFrame } from "../influence/writeStillFrame";
import type { ILooseEnd } from "./ILooseEnd";
import type { ILooseEndSite } from "./ILooseEndSite";
import type { ILooseLoad } from "./ILooseLoad";
import { createStillMove } from "./createStillMove";
import { gripEnd } from "./gripEnd";
import { loadEnd } from "./loadEnd";
import { readGrips } from "./readGrips";
import { turnEndSite } from "./turnEndSite";
import { turnSwing } from "./turnSwing";

describe("The grips of a place that goes with points", (): void => {
  let state: number = 5;
  const draw = (size: number = 1): number => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return size * (state / 2147483648 - 1);
  };
  const vector = (size: number = 1): IAutoMovieVector3 => ({ x: draw(size), y: draw(size), z: draw(size) });
  const list = ({ x, y, z }: IAutoMovieVector3): [number, number, number] => [x, y, z];
  const dot = (a: readonly number[], b: readonly number[]): number => a.reduce((sum, value, k) => sum + value * b[k], 0);
  const NONE: Pick<ILooseEnd, "rigid" | "shift" | "own"> = { rigid: -1, shift: -1, own: null };

  /** An end on the middle of a cord or on a sheet of five points, somewhere in the world. */
  function draft(kind: "cord" | "sheet") {
    const rest: readonly IAutoMovieVector3[] = kind === "cord" ? [0, 1, 2, 3].map((x) => AutoMovieGeometryVector3.add({ x, y: 0, z: 0 }, vector(0.2))) : Array.from({ length: 5 }, () => vector());
    const cord: IAutoMovieRigLooseCord = {
      type: "cord", id: "cord", closed: false, radius: 0.004, density: 0.1, stretch: null, bend: 0, twist: 0, damping: 0, material: "hemp",
      rest: Float64Array.from(rest.flatMap(list)), fixed: [],
    };
    const [line] = AutoMovieGeometryLooseSiteOperations.followLooseSite(cord, [{ index: 1, weight: 0.4 }, { index: 2, weight: 0.6 }], [{ points: rest.length }]);
    assert.ok(line);
    const site: AutoMovieGeometryLooseSiteOperations.ILooseSite = kind === "cord" ? line : { ...line, tangent: null, points: Int32Array.of(0, 1, 2, 3, 4), rest: cord.rest, weights: Float64Array.of(0, 0.4, 0.6, 0, 0) };
    const root: Float64Array = new Float64Array(FRAME);
    const at: IAutoMovieRigidTransform = { position: vector(), rotation: AutoMovieGeometryQuaternion.fromAxisAngleVector(vector()) };
    writeStillFrame(at, root, 0);
    const movers = [{ body: 0, link: 0, move: createStillMove(root, 0) }];
    const places: Float64Array = Float64Array.from(rest.flatMap((one) => list(AutoMovieGeometryVector3.add(at.position, AutoMovieGeometryVector3.add(AutoMovieGeometryQuaternion.rotateVector(at.rotation, one), vector(0.1))))));
    const own: ILooseEndSite = { statement: 1, site, points: [...site.points], offset: null, root: { ...NONE, mover: 0 } };
    const end: ILooseEnd = { ...NONE, mover: -1, index: 0, points: [1, 2], weights: [0.4, 0.6], site: own };
    return { places, own, end, one: { movers, rigids: [], shifts: [], report: createFindingReport("gripEnd"), distance: 0.001 }, count: rest.length };
  }
  /** How a point goes when everything turns about the origin of the world and moves on. */
  const goes = (speed: IAutoMovieVector3, spin: IAutoMovieVector3, place: ArrayLike<number>): number[] => list(AutoMovieGeometryVector3.add(speed, AutoMovieGeometryVector3.cross(spin, { x: place[0], y: place[1], z: place[2] })));

  test("axes turn as the whole does when points and root turn as one", (): void => {
    for (let number: number = 0; number < 100; ++number)
      for (const kind of ["cord", "sheet"] as const) {
        const { one, own, places } = draft(kind);
        const { points, root } = turnEndSite(one, own, places, new Float64Array(0), 0);
        const [speed, spin] = [vector(), vector()];
        for (const [row, wanted] of list(spin).entries()) {
          const parts: number = points.reduce((sum, turn, k) => sum + dot(turn.slice(3 * row, 3 * row + 3), goes(speed, spin, places.subarray(3 * own.points[k]))), 0);
          const found: number = parts + dot(root.slice(3 * row, 3 * row + 3), list(spin));
          assert.ok(Math.abs(found - wanted) < 1e-6, `${kind} ${number}: ${found} instead of ${wanted}`);
        }
      }
  });

  test("a force and a moment do the same work at the place as at what bears them", (): void => {
    for (let number: number = 0; number < 100; ++number)
      for (const kind of ["cord", "sheet"] as const)
        for (const sign of [1, -1] as const) {
          const { one, end, places, count } = draft(kind);
          const place: readonly number[] = list(vector());
          const system = { points: Array.from({ length: count }, (_, k) => k), rigids: [] };
          const { grips, root } = gripEnd(one, system, end, sign, place, places, new Float64Array(0), 0);
          const way: readonly number[] = [...list(vector()), ...list(vector())];
          const [speed, spin] = [vector(), vector()];
          const work: number = readGrips(grips, way).reduce((sum, { point, numbers }) => sum + dot(numbers, goes(speed, spin, places.subarray(3 * point))), 0);
          const whole: number = work + (root ? dot(turnSwing(root, way), list(spin)) : 0);
          const wanted: number = sign * (dot(way.slice(0, 3), goes(speed, spin, place)) + dot(way.slice(3), list(spin)));
          assert.ok(Math.abs(whole - wanted) < 1e-6, `${kind} ${number}: ${whole} instead of ${wanted}`);
        }
  });

  test("each set of point derivatives shares one fit and gives no turn after collapse", (): void => {
    const { one, own }: ReturnType<typeof draft> = draft("sheet");
    const flat: number[] = [0, 0, 0, 0.02, 0, 0, 0, 0.02, 0];
    const empty: Float64Array = new Float64Array(0);
    for (const rest of [Float64Array.from(flat), Float64Array.from([...flat, 0, 0, 0.02])]) {
      let reads: number = 0;
      const count: number = rest.length / 3;
      const points: Int32Array = Int32Array.from({ length: count }, (_: unknown, i: number): number => i);
      const site: AutoMovieGeometryLooseSiteOperations.ILooseSite = {
        points, rotation: AutoMovieGeometryQuaternion.identity(), tangent: null, weights: new Float64Array(count).fill(1 / count),
        get rest(): Float64Array { ++reads; return rest; },
      };
      const end: ILooseEndSite = { ...own, points: [...points], site };
      const fit: ReturnType<typeof turnEndSite> = turnEndSite(one, end, rest, empty, 0);
      const spin: IAutoMovieVector3 = { x: 2, y: -1, z: 3 };
      const speed: IAutoMovieVector3 = { x: 0.1, y: 0.2, z: -0.1 };
      for (const [row, wanted] of list(spin).entries()) {
        const value: number = fit.points.reduce(
          (sum: number, turn: readonly number[], i: number): number =>
            sum + dot(turn.slice(3 * row, 3 * row + 3), goes(speed, spin, rest.subarray(3 * i))),
          0,
        );
        assert.ok(Math.abs(value - wanted) < 1e-6);
      }
      const collapsed: ReturnType<typeof turnEndSite> = turnEndSite(one, end, new Float64Array(rest.length), empty, 0);
      assert.ok(collapsed.points.every((turn: readonly number[]): boolean =>
        turn.every((value: number): boolean => value === 0)));
      assert.equal(reads, 2);
    }
  });

  test("only the root carries twist on a straight cord without reading point velocities", (): void => {
    const { one, own, end }: ReturnType<typeof draft> = draft("cord");
    const rest: Float64Array = Float64Array.of(-0.02, 0, 0, 0, 0, 0, 0.02, 0, 0);
    const frame: Float64Array = new Float64Array(FRAME);
    writeStillFrame({ position: { x: 0, y: 0, z: 0 }, rotation: AutoMovieGeometryQuaternion.identity() }, frame, 0);
    let reads: number = 0;
    let weights: number = 0;
    const site: AutoMovieGeometryLooseSiteOperations.ILooseSite = {
      points: Int32Array.of(0, 1, 2), tangent: Float64Array.of(-1, 0, 1), rotation: AutoMovieGeometryQuaternion.identity(),
      get rest(): Float64Array { ++reads; return rest; },
      get weights(): Float64Array { ++weights; return Float64Array.of(0, 1, 0); },
    };
    const loads: readonly ILooseLoad[] = loadEnd(
      { ...one, movers: [{ body: 0, link: 0, move: createStillMove(frame, 0) }] },
      { ...end, points: [1], weights: [1], site: { ...own, points: [0, 1, 2], site } },
      { statement: 1, point: [0, 0.1, 0], force: [0, 0, 2], moment: [0.4, 1, -1] },
      rest, new Float64Array(0), 0,
    );
    assert.equal(loads.length, 1);
    const [x, y, z]: readonly [number, number, number] = loads[0]!.moment!;
    assert.ok(Math.abs(x - 0.6) < 1e-6 && Math.abs(y) < 1e-6 && Math.abs(z) < 1e-6);
    assert.deepEqual([reads, weights], [1, 0]);
  });
});
