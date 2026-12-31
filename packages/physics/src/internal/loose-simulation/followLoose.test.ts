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
      rig: { type: "rig", id: "one", links: [{ id: "root", mass: null, solids: [] }], materials: [{ id: "hemp" }], loose: [cord] },
      digest: "one", links: [{ id: "root", parent: -1, last: 0, joint: -1, first: -1, count: 0 }],
      coordinates: [], sites: [], shares: [], couplings: [], ends: [], carriers: [], symmetries: [], mass: null,
    };
    return {
      bodies: [{ body: 0, rig, loose: [0], pieces: { body: 0, interval: { start: 0, end: 10 }, holder: -1, place: curve("place", place), attitude: curve("attitude", turn.map((value) => [value])), coordinates: [], still: new Float64Array(0) } }],
      led: [], contacts: [], laws: [], changes: [], gravity: { x: 0, y: -G, z: 0 }, tolerance: { distance: 0.001, angle: 0.1, time: 0.001 }, interval: { start: 0, end: 5 }, start: "settled",
    };
  }
  function tipOf(props: IProps): readonly number[] {
    const answer = AutoMoviePhysicsLooseFollowing.follow(props);
    assert.ok(answer.success, answer.success ? "" : JSON.stringify(answer.errors));
    return [...answer.value.end[0].places.slice(-3)];
  }

  test("restores the mover after editing statements and explicit simulation on the same choice", () => {
    const stated: AutoMoviePhysicsLooseFollowing.IStated[] = ["met", "immersed"];
    const choice = { type: "cord" as const, simulated: false, stated };
    const choose = AutoMoviePhysicsLooseFollowing.choose;
    const first = choose(choice);
    assert.deepEqual(first, { by: "lag", because: null });
    for (const [last, simulated, because] of [
      ["held", false, "stated"], ["held", true, "asked"], ["immersed", false, null],
    ] as const) {
      stated[1] = last;
      choice.simulated = simulated;
      const result = choose(choice);
      assert.deepEqual(result, choose({ type: "cord", simulated, stated: ["met", last] }));
      assert.deepEqual(result, because === null ? first : { by: "simulation", because });
    }
  });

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
    const answer = AutoMoviePhysicsLooseFollowing.follow(props);
    assert.ok(answer.success, answer.success ? "" : JSON.stringify(answer.errors));
    const { places } = answer.value.end[0];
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

  test("a part that nothing holds goes with the root of its body in the shape in which it is laid or handed on", (): void => {
    // The root moves along x and stands turned by a quarter about z, which brings y to -x.
    const half: number = Math.SQRT1_2;
    const free = (more: Partial<IAutoMovieRigLooseCord>): IProps => hang([[0, 1], [0], [0]], [0, 0, half, half], { fixed: [], ...more });
    const begin: Float64Array = Float64Array.from([0, 1, 2, 3, 4].flatMap((k) => [0, 0, k / 4]));
    const places: Float64Array = Float64Array.from([0, 1, 2, 3, 4].flatMap((k) => [0, k / 4, 0]));
    const handed: IProps = { ...free({}), start: [{ part: { body: 0, link: null, loose: 0 }, places, speeds: new Float64Array(15), rest: null, memory: new Float64Array(0) }] };
    for (const [props, wanted] of [[free({}), [6, 0, 0]], [free({ begin }), [5, 0, 1]], [handed, [5, 1, 0]]] as const) {
      for (const [axis, found] of tipOf(props).entries()) assert.ok(Math.abs(found - wanted[axis]) < 1e-3, `axis ${axis}: ${found} instead of ${wanted[axis]}`);
    }
  });

  test("a part follows until its author asks for its forces, by name or by a statement that only they show", (): void => {
    const plain: AutoMoviePhysicsLooseFollowing.IChoice = { type: "cord", simulated: false, stated: [] };
    const choose = (more: Partial<AutoMoviePhysicsLooseFollowing.IChoice>): string | null => AutoMoviePhysicsLooseFollowing.choose({ ...plain, ...more }).because;
    assert.deepEqual([choose({}), choose({ type: "sheet", stated: ["met", "shaped", "immersed"] })], [null, null]);
    assert.deepEqual([choose({ stated: ["met", "pushed"] }), choose({ stated: ["cut"] }), choose({ stated: ["held"] })], ["stated", "stated", "stated"]);
    assert.deepEqual([choose({ simulated: true }), choose({ type: "joints", simulated: true }), choose({ type: "joints" })], ["asked", "asked", null]);
    assert.equal(AutoMoviePhysicsLooseFollowing.choose({ ...plain, type: "joints" }).by, "pose");
  });

  test("what is fixed goes exactly with its link", (): void => {
    const { value } = AutoMoviePhysicsLooseFollowing.follow(hang([[0, 1], [0], [0]], [0, 0, 0, 1], {}));
    assert.deepEqual([...value.end[0].places.slice(0, 3)], [5, zero.y, zero.z]);
  });

  test("choose dispatches every loose type against every statement kind and empty lists", (): void => {
    const types = ["cord", "sheet", "volume", "joints"] as const;
    const shown = ["shaped", "met", "immersed"] as const;
    const forced = ["held", "pushed", "cut"] as const;
    for (const type of types) {
      assert.deepEqual(
        AutoMoviePhysicsLooseFollowing.choose({ type, simulated: true, stated: [] }),
        { by: "simulation", because: "asked" },
      );
      const expectedIdle = type === "joints"
        ? { by: "pose", because: null }
        : { by: "lag", because: null };
      assert.deepEqual(
        AutoMoviePhysicsLooseFollowing.choose({ type, simulated: false, stated: [] }),
        expectedIdle,
      );
      for (const one of shown) {
        assert.deepEqual(
          AutoMoviePhysicsLooseFollowing.choose({ type, simulated: false, stated: [one] }),
          expectedIdle,
        );
      }
      assert.deepEqual(
        AutoMoviePhysicsLooseFollowing.choose({ type, simulated: false, stated: [...shown] }),
        expectedIdle,
      );
      for (const one of forced) {
        assert.deepEqual(
          AutoMoviePhysicsLooseFollowing.choose({ type, simulated: false, stated: [one] }),
          type === "joints" ? { by: "pose", because: null } : { by: "simulation", because: "stated" },
        );
        assert.deepEqual(
          AutoMoviePhysicsLooseFollowing.choose({ type, simulated: false, stated: ["met", one] }),
          type === "joints" ? { by: "pose", because: null } : { by: "simulation", because: "stated" },
        );
      }
    }
  });

  test("follow rescales cord equilibrium displacements consistently with length and time units", (): void => {
    const sL: number = 2.5;
    const sT: number = 1.6;
    const gain: number = 1;
    const baseTip = tipOf(hang([[0, 0, gain / 2], [0], [0]], [0, 0, 0, 1], {}));
    const scaledGain: number = gain * (sL / (sT * sT));
    const scaledCord: Partial<IAutoMovieRigLooseCord> = {
      radius: 0.004 * sL,
      rest: Float64Array.from([0, 1, 2, 3, 4].flatMap((k) => [0, (-k / 4) * sL, 0])),
    };
    const scaledProps: IProps = {
      ...hang([[0, 0, scaledGain / 2], [0], [0]], [0, 0, 0, 1], scaledCord),
      gravity: { x: 0, y: -G * (sL / (sT * sT)), z: 0 },
      tolerance: { distance: 0.001 * sL, angle: 0.1, time: 0.001 * sT },
      interval: { start: 0, end: 5 * sT },
    };
    const scaledTip = tipOf(scaledProps);
    for (let axis: number = 0; axis < 3; ++axis)
      assert.ok(Math.abs(scaledTip[axis]! - baseTip[axis]! * sL) < 2e-3 * sL, `axis ${axis}: ${scaledTip[axis]} vs ${baseTip[axis]! * sL}`);
  });

  test("restores followed cord end state and findings after editing and undoing bend stiffness", (): void => {
    const half: number = Math.SQRT1_2;
    const props = hang([[0], [0], [0]], [0, 0, half, half], { bend: 0 });
    const cord = props.bodies[0]!.rig.rig.loose![0] as { bend: number };
    const first = AutoMoviePhysicsLooseFollowing.follow(props);
    assert.ok(first.success);
    for (const bend of [1e6, 0]) {
      cord.bend = bend;
      const measured = AutoMoviePhysicsLooseFollowing.follow(props);
      const fresh = AutoMoviePhysicsLooseFollowing.follow(hang([[0], [0], [0]], [0, 0, half, half], { bend }));
      assert.deepEqual(measured, fresh);
      if (bend === 0) assert.deepEqual(measured, first);
      else assert.notDeepEqual(measured.value.end[0]!.places, first.value.end[0]!.places);
    }
  });
});
