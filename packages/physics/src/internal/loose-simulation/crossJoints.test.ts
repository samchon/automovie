import type { IAutoMovieResolvedRig, IAutoMovieStagedCurve, IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMoviePhysicsLooseSimulation } from "../../services/AutoMoviePhysicsLooseSimulation";

describe("A cut through loose joints", (): void => {
  const COUNT: number = 3;
  /** Three blocks of a tenth of a metre that hang below each other from a root in the origin. */
  function hang(): AutoMoviePhysicsLooseSimulation.IBody {
    const names: readonly string[] = ["root", ...Array.from({ length: COUNT }, (_, k) => `link${k}`)];
    const mass = { mass: 1, centre: { x: 0, y: -0.05, z: 0 }, moments: { x: 0.01, y: 0.01, z: 0.01 }, products: { x: 0, y: 0, z: 0 } };
    const rig: IAutoMovieResolvedRig = {
      rig: {
        type: "rig", id: "chain", location: { file: "chain.ts", line: 1, column: 1 },
        links: names.map((id, link) => ({ id, mass: link === 0 ? null : mass, solids: [] })),
        joints: names.slice(1).map((child, k) => ({
          id: `joint${k}`, parent: names[k], child, frame: { position: { x: 0, y: k === 0 ? 0 : -0.1, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } }, motion: { type: "axes", axes: [{ id: "swing", motion: "turn", direction: { x: 0, y: 0, z: 1 }, range: null, rest: 0, stiffness: 0, damping: 0, friction: 0 }] },
        })),
        loose: [{ type: "joints", id: "tail", joints: names.slice(1).map((_, k) => `joint${k}`) }],
      },
      digest: "chain", links: names.map((id, link) => ({ id, parent: link - 1, last: COUNT, joint: link - 1, first: link - 1, count: link === 0 ? 0 : 1 })),
      coordinates: names.slice(1).map((_, k) => ({ of: `joint${k}`, axis: "swing", link: k + 1, motion: "turn", unit: "deg", least: -Infinity, most: Infinity, rest: 0, by: null })),
      sites: [], shares: [], couplings: [], ends: [], carriers: [], symmetries: [], mass: null,
    };
    const curve = (kind: "place" | "attitude", values: readonly number[]): IAutoMovieStagedCurve => ({ kind, width: values.length as 3 | 4, times: Float64Array.of(0, 100), coefficients: Float64Array.from(values.flatMap((value) => [value, 0, 0, 0])) });
    return { body: 0, loose: [0], shape: [], rig, pieces: { body: 0, interval: { start: 0, end: 100 }, holder: -1, place: curve("place", [0, 0, 0]), attitude: curve("attitude", [0, 0, 0, 1]), coordinates: Array.from({ length: COUNT }, () => null), still: new Float64Array(COUNT) } };
  }
  const INTO: IAutoMovieVector3 = { x: 0, y: 0, z: 0.2 };
  function simulate(height: number): ReturnType<typeof AutoMoviePhysicsLooseSimulation.simulate> {
    return AutoMoviePhysicsLooseSimulation.simulate({
      bodies: [hang()], led: [], holds: [], contacts: [], laws: [], gravity: { x: 0, y: -9.81, z: 0 }, tolerance: { distance: 0.001, angle: 0.1, time: 0.001 }, interval: { start: 0, end: 0.6 }, start: "settled", most: 1e12,
      changes: [{ type: "cut", statement: 7, part: { body: 0, link: null, loose: 0 }, path: Float64Array.of(-0.1, height, -0.1, 0.1, height, -0.1), seconds: Float64Array.of(0.1, 0.3), into: INTO }],
    });
  }

  test("the joint in the cut opens when the line has come there, and what hangs on it falls", (): void => {
    const read = simulate(-0.1);
    assert.ok(read.success, read.success ? "" : read.errors.map(({ reason }) => reason).join());
    const { events: [parted, ...more], end: [state] } = read.value;
    assert.deepEqual([more.length, parted.kind, parted.statement, parted.a, parted.b], [0, "parted", 7, { body: 0, link: 2, loose: null }, { body: 0, link: 1, loose: null }]);
    assert.ok(Math.abs(parted.second - 0.2) < 0.003, `at ${parted.second}`);
    assert.deepEqual(state.parted?.map(({ link }) => link), [2]);
  });

  test("a cut beside every joint opens the nearest one and tells how far off that is", (): void => {
    const read = simulate(-0.13);
    assert.ok(!read.success);
    const [{ kind, value }] = read.errors;
    assert.deepEqual([read.errors.length, kind], [1, "missed"]);
    assert.ok(Array.isArray(value) && Math.abs(value[1] - 0.03) < 1e-9, String(value));
    assert.deepEqual(read.value.events.map(({ kind: what, statement, a }) => [what, statement, a.link]), [["parted", 7, 2]]);
  });
});
