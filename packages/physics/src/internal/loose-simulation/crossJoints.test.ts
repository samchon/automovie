import type { IAutoMovieResolvedRig, IAutoMovieStagedCurve, IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMoviePhysicsLooseSimulation } from "../../services/AutoMoviePhysicsLooseSimulation";
import { createFindingReport } from "../findings/createFindingReport";
import type { IFinding } from "../findings/IFinding";
import type { ILooseGroup } from "./ILooseGroup";
import type { ILooseJoint } from "./ILooseJoint";
import type { ILooseUnlink } from "./ILooseUnlink";
import { crossJoints } from "./crossJoints";

describe("A cut through loose joints", (): void => {
  const COUNT: number = 3;
  /** Three blocks of a tenth of a metre that hang below each other from a root in the origin. */
  function hang(rests: readonly number[] = [0, 0, 0]): AutoMoviePhysicsLooseSimulation.IBody {
    const names: readonly string[] = ["root", ...Array.from({ length: COUNT }, (_, k) => `link${k}`)];
    const mass = { mass: 1, centre: { x: 0, y: -0.05, z: 0 }, moments: { x: 0.01, y: 0.01, z: 0.01 }, products: { x: 0, y: 0, z: 0 } };
    const rig: IAutoMovieResolvedRig = {
      rig: {
        type: "rig", id: "chain",
        links: names.map((id, link) => ({ id, mass: link === 0 ? null : mass, solids: [] })),
        joints: names.slice(1).map((child, k) => ({
          id: `joint${k}`, parent: names[k], child, frame: { position: { x: 0, y: k === 0 ? 0 : -0.1, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } }, motion: { type: "axes", axes: [{ id: "swing", motion: "turn", direction: { x: 0, y: 0, z: 1 }, range: null, rest: 0, stiffness: 0, damping: 0, friction: 0 }] },
        })),
        loose: [{ type: "joints", id: "tail", joints: names.slice(1).map((_, k) => `joint${k}`) }],
      },
      digest: "chain", links: names.map((id, link) => ({ id, parent: link - 1, last: COUNT, joint: link - 1, first: link - 1, count: link === 0 ? 0 : 1 })),
      coordinates: names.slice(1).map((_, k) => ({ of: `joint${k}`, axis: "swing", link: k + 1, motion: "turn", unit: "deg", least: -Infinity, most: Infinity, rest: rests[k]!, by: null })),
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

  /** One cut of the hanging chain, whose joints stand at the heights 0, -0.1 and -0.2 on the y axis. */
  function cut(path: readonly number[], seconds: readonly number[], more: Partial<AutoMoviePhysicsLooseSimulation.ICut> = {}): AutoMoviePhysicsLooseSimulation.ICut {
    return { type: "cut", statement: 7, part: { body: 0, link: null, loose: 0 }, path: Float64Array.from(path), seconds: Float64Array.from(seconds), into: INTO, ...more };
  }

  /** The joints that some cuts open, where so many joints of another part are listed before those of the chain. */
  function open(
    changes: readonly AutoMoviePhysicsLooseSimulation.ICut[],
    { rests, before = 0 }: { readonly rests?: readonly number[]; readonly before?: number } = {},
  ): { readonly unlinks: readonly ILooseUnlink[]; readonly findings: readonly IFinding[] } {
    const report = createFindingReport("crossJoints");
    const chain: ILooseGroup = { index: 0, part: { body: 0, link: null, loose: 0 }, first: before, count: COUNT, joint: before, joints: COUNT, coordinate: before, coordinates: COUNT };
    const root: ILooseGroup = { ...chain, part: { body: 0, link: 0, loose: null }, first: before + COUNT, count: 1, joints: 0, coordinates: 0 };
    const joints: readonly ILooseJoint[] = Array.from({ length: before + COUNT }, (_, child) => ({
      child, parent: child - 1, shift: -1, mover: -1, frame: new Float64Array(12), motion: { type: "axes", axes: [] }, first: child, freedoms: [], lever: 1, breaks: null, off: null,
    }));
    const unlinks = crossJoints(report, { bodies: [hang(rests)], changes, tolerance: { distance: 0.001, angle: 0.1, time: 0.001 } }, {
      groups: [chain, root], joints, rigids: joints.map(({ child }) => ({ link: child < before ? 0 : child - before + 1 })),
    });
    return { unlinks, findings: report.findings };
  }

  // Second and distance follow from the coordinates of the line alone. The line of each way but one is led 0.2 metres along z.
  test.each([
    ["through the second joint, half way", [-0.1, -0.1, -0.1, 0.1, -0.1, -0.1], [0.1, 0.3], {}, 1, 0.2, 0],
    ["half a millimetre beside it, which counts as met", [-0.1, -0.1005, -0.1, 0.1, -0.1005, -0.1], [0.1, 0.3], {}, 1, 0.2, 0],
    ["30 mm below the second joint", [-0.1, -0.13, -0.1, 0.1, -0.13, -0.1], [0.1, 0.3], {}, 1, 0.2, 0.03],
    ["40 mm above the third joint", [-0.1, -0.16, -0.1, 0.1, -0.16, -0.1], [0.1, 0.3], {}, 2, 0.2, 0.04],
    ["through the third joint, a quarter into the second stretch", [-0.3, -0.2, -0.1, -0.1, -0.2, -0.1, 0.3, -0.2, -0.1], [0, 1, 3], {}, 2, 1.5, 0],
    ["a way that ends 40 mm before the joint", [-0.3, -0.1, -0.1, -0.04, -0.1, -0.1], [0.1, 0.3], {}, 1, 0.3, 0.04],
    ["a way that begins 50 mm behind the joint", [0.05, -0.1, -0.1, 0.3, -0.1, -0.1], [0.1, 0.3], {}, 1, 0.1, 0.05],
    ["a surface that ends 50 mm in front of the joint", [-0.1, -0.1, -0.25, 0.1, -0.1, -0.25], [0.1, 0.3], {}, 1, 0.2, 0.05],
    ["a line alone, 100 mm in front of the joint", [-0.1, -0.1, -0.1, 0.1, -0.1, -0.1], [0.1, 0.3], { into: undefined }, 1, 0.2, 0.1],
    ["a line that stands 30 mm beside the joint and then leaves", [-0.03, -0.1, -0.1, -0.03, -0.1, -0.1, -0.3, -0.1, -0.1], [0.1, 0.2, 0.3], {}, 1, 0.1, 0.03],
  ] as const)("%s", (_, path, seconds, more, joint, second, far): void => {
    const { unlinks, findings } = open([cut(path, seconds, more)]);
    assert.deepEqual(unlinks.map((one) => [one.joint, one.statement]), [[joint, 7]]);
    assert.ok(Math.abs(unlinks[0]!.second - second) < 1e-12, `at ${unlinks[0]!.second}`);
    assert.deepEqual(findings.map(({ kind }) => kind), far === 0 ? [] : ["missed"]);
    for (const { value } of findings) {
      assert.ok(Array.isArray(value) && value[0] === 7);
      assert.ok(Math.abs(value[1] - far) < 1e-12, `${value[1]} beside it`);
    }
  });

  test("a chain is cut as it stands at rest, bent joints included", (): void => {
    // The first joint rests at a right angle, which takes the others from below it to x = 0.1 and x = 0.2.
    const { unlinks, findings } = open([cut([0.2, -0.1, -0.1, 0.2, 0.3, -0.1], [0, 1])], { rests: [90, 0, 0] });
    assert.deepEqual([unlinks.length, unlinks[0]!.joint, findings.length], [1, 2, 0]);
    assert.ok(Math.abs(unlinks[0]!.second - 0.25) < 1e-12);
  });

  test("each cut opens one joint of the part that it names, by its number among all joints", (): void => {
    const [upper, lower] = [-0.1, -0.2].map((height) => [-0.1, height, -0.1, 0.1, height, -0.1]);
    const seconds: readonly number[] = [0, 1];
    const { unlinks } = open([
      cut(lower!, seconds, { statement: 3 }),
      cut(upper!, seconds, { statement: 4, part: { body: 1, link: null, loose: 0 } }),
      cut(upper!, seconds, { statement: 5, part: { body: 0, link: null, loose: 1 } }),
      cut(upper!, seconds, { statement: 6, part: { body: 0, link: null, loose: null } }),
    ], { before: 4 });
    assert.deepEqual(unlinks.map(({ joint, statement }) => [joint, statement]), [[6, 3], [5, 6]]);
  });
});
