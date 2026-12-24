import type { IAutoMovieResolvedRig, IAutoMovieRigLooseCord, IAutoMovieStagedCurve } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMoviePhysicsLooseFollowing } from "../../services/AutoMoviePhysicsLooseFollowing";

type IProps = AutoMoviePhysicsLooseFollowing.IProps;

describe("Loose parts that follow what holds them", (): void => {
  const G: number = 9.81;
  const zero = { x: 0, y: 0, z: 0 };
  /** Curves of one cubic from second 0 to 10. */
  function curve(kind: IAutoMovieStagedCurve["kind"], rows: readonly (readonly number[])[]): IAutoMovieStagedCurve {
    return { kind, width: rows.length as 1 | 3 | 4, times: Float64Array.of(0, 10), coefficients: Float64Array.from(rows.flatMap((row) => [0, 1, 2, 3].map((k) => row[k] ?? 0))) };
  }
  /** A cord of one metre that hangs down from the root. */
  function hang(place: readonly (readonly number[])[], turn: readonly number[], more: Partial<IAutoMovieRigLooseCord>): IProps {
    const cord: IAutoMovieRigLooseCord = {
      type: "cord", id: "cord", closed: false, radius: 0.004, density: 0.1, stretch: null, bend: 0, twist: 0, material: "hemp",
      rest: Float64Array.from([0, 1, 2, 3, 4].flatMap((k) => [0, -k / 4, 0])), fixed: [{ link: "root", points: Uint32Array.of(0) }], ...more,
    };
    const rig: IAutoMovieResolvedRig = {
      rig: { type: "rig", id: "one", location: { file: "lag.ts", line: 1, column: 1 }, links: [{ id: "root", mass: null, solids: [] }], materials: [{ id: "hemp" }], loose: [cord] },
      digest: "one", links: [{ id: "root", parent: -1, last: 0, joint: -1, first: -1, count: 0 }],
      coordinates: [], sites: [], shares: [], couplings: [], ends: [], carriers: [], symmetries: [], mass: null,
    };
    return {
      bodies: [{ body: 0, rig, loose: [0], pieces: { body: 0, interval: { start: 0, end: 10 }, holder: -1, place: curve("place", place), attitude: curve("attitude", turn.map((value) => [value])), coordinates: [], still: new Float64Array(0) } }],
      led: [], contacts: [], laws: [], changes: [], gravity: { x: 0, y: -G, z: 0 }, tolerance: { distance: 0.001, angle: 0.1, time: 0.001 }, interval: { start: 0, end: 5 }, start: "settled",
    };
  }
  function tipOf(props: IProps): readonly number[] {
    const { value } = AutoMoviePhysicsLooseFollowing.follow(props);
    return [...value.end[0].places.slice(-3)];
  }

  test("a limp cord hangs down however its root is turned, and a stiff one goes with it", (): void => {
    const half: number = Math.SQRT1_2;
    const [limp, stiff] = [0, 1e6].map((bend) => tipOf(hang([[0], [0], [0]], [0, 0, half, half], { bend })));
    assert.ok(Math.abs(limp[0]) < 1e-3 && Math.abs(limp[1] + 1) < 1e-3, `the limp one ends at ${limp}`);
    assert.ok(Math.abs(stiff[0] - 1) < 1e-3 && Math.abs(stiff[1]) < 1e-3, `the stiff one ends at ${stiff}`);
  });

  test("a cord on a root that gains speed evenly stays behind as a plumb line does", (): void => {
    const gain: number = 1;
    const [x, y] = tipOf(hang([[0, 0, gain / 2], [0], [0]], [0, 0, 0, 1], {}));
    // The line of rest runs along weight less gain, and a point goes a little too far before its length is kept.
    assert.ok(Math.abs((x - (gain / 2) * 25) / y - gain / G) < 1e-3, `It leans by ${(x - (gain / 2) * 25) / y}`);
  });

  test("a stated lag counts in place of the weight, and nearer points have less of it", (): void => {
    const [gain, lag]: readonly number[] = [0.4, 1];
    const props: IProps = { ...hang([[0, 0, gain / 2], [0], [0]], [0, 0, 0, 1], { lag }), gravity: zero };
    const { places } = AutoMoviePhysicsLooseFollowing.follow(props).value.end[0];
    // Each point stays behind by the gain over its squared rate, which is 2 / lag at the end and grows inwards.
    for (const point of [2, 4]) {
      const [x, y] = [places[3 * point], places[3 * point + 1]];
      assert.ok(Math.abs((x - (gain / 2) * 25) / y - (gain * lag * lag) / 4) < 1e-3, `Point ${point} leans by ${(x - (gain / 2) * 25) / y}`);
    }
  });

  test("in an even wind a cord leans by the ratio of the push to its weight, and in still air by its own way", (): void => {
    const [density, speed]: readonly number[] = [1.2, 5];
    const air = (flow: number): IProps["laws"][number] => ({
      type: "fluid", statement: 1, during: { start: 0, end: 10 }, size: null, on: [0], bounded: false, density, viscosity: 0, flow: { ...zero, x: flow },
      surface: { type: "moves", move: { place: curve("place", [[0], [0], [0]]), attitude: curve("attitude", [[0], [0], [0], [1]]) } },
    });
    // Per kilogram: half of the density times the width of 8 mm and the squared speed, and the weight less that of the air it displaces.
    const push: number = ((density / 2) * 0.008 * speed * speed) / 0.1;
    const lean: number = push / (G * (1 - (density * Math.PI * 0.004 * 0.004) / 0.1));
    for (const [goes, flows] of [[0, speed], [-speed, 0]]) {
      const [x, y] = tipOf({ ...hang([[0, goes], [0], [0]], [0, 0, 0, 1], {}), laws: [air(flows)] });
      assert.ok(Math.abs((x - 5 * goes) / -y - lean) < 1e-3, `It leans by ${(x - 5 * goes) / -y} instead of ${lean}`);
    }
  });

  test("a cord on a root that goes evenly hangs still beside it", (): void => {
    const [x, y, z] = tipOf(hang([[1, 2], [0], [0, -1]], [0, 0, 0, 1], {}));
    for (const [found, wanted] of [[x, 11], [y, -1], [z, -5]]) assert.ok(Math.abs(found - wanted) < 1e-3, `${found} instead of ${wanted}`);
  });

  test("a part that nothing holds is told", (): void => {
    const read = AutoMoviePhysicsLooseFollowing.follow(hang([[0], [0], [0]], [0, 0, 0, 1], { fixed: [] }));
    assert.deepEqual(read.success ? [] : read.errors.map(({ kind }) => kind), ["unsupported"]);
    assert.ok(Math.abs(read.value.end[0].places[13] + 1) < 1e-3);
  });

  test("a held part follows until something is stated that only forces show", (): void => {
    const held: AutoMoviePhysicsLooseFollowing.IChoice = { type: "cord", held: true, simulated: false, stated: [] };
    const choose = (more: Partial<AutoMoviePhysicsLooseFollowing.IChoice>): string | null => AutoMoviePhysicsLooseFollowing.choose({ ...held, ...more }).because;
    assert.deepEqual([choose({}), choose({ type: "sheet", stated: ["met", "shaped", "immersed"] })], [null, null]);
    assert.deepEqual([choose({ stated: ["met", "pushed"] }), choose({ stated: ["cut"] }), choose({ stated: ["held"] })], ["stated", "stated", "stated"]);
    assert.deepEqual([choose({ simulated: true }), choose({ type: "joints" }), choose({ held: false })], ["asked", "joints", "unheld"]);
  });

  test("what is fixed goes exactly with its link", (): void => {
    const { value } = AutoMoviePhysicsLooseFollowing.follow(hang([[0, 1], [0], [0]], [0, 0, 0, 1], {}));
    assert.deepEqual([...value.end[0].places.slice(0, 3)], [5, zero.y, zero.z]);
  });
});
