import type { IAutoMovieResolvedRig, IAutoMovieRigLooseCord, IAutoMovieStagedCurve } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMoviePhysicsLooseHanding } from "./AutoMoviePhysicsLooseHanding";
import { AutoMoviePhysicsLooseSimulation } from "./AutoMoviePhysicsLooseSimulation";

type IProps = AutoMoviePhysicsLooseSimulation.IProps;
type ISimulated = AutoMoviePhysicsLooseSimulation.ISimulated;

describe("Cords that are cut", (): void => {
  const G: number = 9.81;
  const part: AutoMoviePhysicsLooseSimulation.IPart = { body: 0, link: null, loose: 0 };
  function curve(kind: IAutoMovieStagedCurve["kind"], values: readonly number[], rates: readonly number[] = []): IAutoMovieStagedCurve {
    return { kind, width: values.length as 1 | 3 | 4, times: Float64Array.of(0, 100), coefficients: Float64Array.from(values.flatMap((value, k) => [value, rates[k] ?? 0, 0, 0])) };
  }
  function move(place: readonly number[], speed: readonly number[] = []): AutoMoviePhysicsLooseSimulation.ILed["move"] {
    return { place: curve("place", place, speed), attitude: curve("attitude", [0, 0, 0, 1]) };
  }
  /** A cord of one metre and ten pieces that hangs from a root in the origin. */
  function hang(): AutoMoviePhysicsLooseSimulation.IBody {
    const cord: IAutoMovieRigLooseCord = {
      type: "cord", id: "cord", closed: false, radius: 0.004, density: 0.1, stretch: null, bend: 0, twist: 0, damping: 0.5, material: "hemp",
      rest: Float64Array.from({ length: 33 }, (_, k) => (k % 3 === 1 ? -(k - 1) / 30 : 0)), fixed: [{ link: "root", points: Uint32Array.of(0) }],
    };
    const rig: IAutoMovieResolvedRig = {
      rig: { type: "rig", id: "one", links: [{ id: "root", mass: null, solids: [] }], materials: [{ id: "hemp" }], loose: [cord] },
      digest: "one", links: [{ id: "root", parent: -1, last: 0, joint: -1, first: -1, count: 0 }],
      coordinates: [], sites: [], shares: [], couplings: [], ends: [], carriers: [], symmetries: [], mass: null,
    };
    return { body: 0, loose: [0], shape: [], rig, pieces: { body: 0, interval: { start: 0, end: 100 }, holder: -1, ...move([0, 0, 0]), coordinates: [], still: new Float64Array(0) } };
  }
  function ask(props: Partial<IProps>): ReturnType<typeof AutoMoviePhysicsLooseSimulation.simulate> {
    return AutoMoviePhysicsLooseSimulation.simulate({
      bodies: [hang()], led: [], holds: [], contacts: [], changes: [], laws: [], gravity: { x: 0, y: -G, z: 0 },
      tolerance: { distance: 0.001, angle: 0.1, time: 0.001 }, interval: { start: 0, end: 1 }, start: "settled", most: 1e12, ...props,
    });
  }
  function simulate(props: Partial<IProps>): ISimulated {
    const read = ask(props);
    assert.ok(read.success, read.success ? "" : read.errors[0].reason);
    return read.value;
  }
  /** The last stored place of each point. */
  function last({ loose: [blocks] }: ISimulated): number[][] {
    const { places, points } = blocks[blocks.length - 1];
    const all: number[] = [...places.slice(-3 * points)];
    return Array.from({ length: points }, (_, point) => all.slice(3 * point, 3 * point + 3));
  }
  function hand(state: AutoMoviePhysicsLooseSimulation.IState, continues: boolean): AutoMoviePhysicsLooseSimulation.IState {
    const handed = AutoMoviePhysicsLooseHanding.hand({ state, continues });
    assert.ok(handed.success);
    return handed.value;
  }
  function near(found: number, wanted: number, most: number, what: string): void {
    assert.ok(Math.abs(found - wanted) <= most, `${what}: ${found} instead of ${wanted}`);
  }
  /** Across the cord at 0.45 metres, through it at second 0.5. */
  const line: AutoMoviePhysicsLooseSimulation.ICut = { type: "cut", statement: 5, part, path: Float64Array.of(-0.1, -0.45, 0, 0.1, -0.45, 0), seconds: Float64Array.of(0.25, 0.75) };
  const edge: AutoMoviePhysicsLooseSimulation.IEdge = {
    type: "edge", statement: 6, part, from: { x: 0, y: 0, z: -0.1 }, to: { x: 0, y: 0, z: 0.1 }, move: move([-1, -0.45, 0], [2, 0, 0]), during: { start: 0.25, end: 0.75 },
  };

  test("the lower part falls from the second of the cut, and the upper one hangs on", (): void => {
    for (const change of [line, edge]) {
      const found = simulate({ changes: [change] });
      const [block] = found.loose[0];
      assert.equal(block.points, 13, change.type);
      assert.equal(block.cells?.length, 22);
      assert.equal(block.from?.points.length, 39);
      const [cut, ...more] = found.events;
      assert.deepEqual([more.length, cut.kind, cut.statement, cut.a, cut.b], [0, "parted", change.statement, part, part]);
      near(cut.second, 0.5, 0.002, "second");
      near(cut.point.y, -0.45, 0.002, "place");
      const places = last(found);
      near(places[4][1], -0.4, 0.002, "above the cut");
      near(places[10][1], -1 - (G * 0.25) / 2, 0.015, "lower end");
      const [upper, lower] = [places[11][1], places[12][1]].sort((a, b) => b - a);
      near(upper, -0.45, 0.002, "upper lip");
      near(lower, -0.45 - (G * 0.25) / 2, 0.015, "lower lip");
    }
  });

  test("nothing is weaker before the second of a cut", (): void => {
    const places = last(simulate({ changes: [line], interval: { start: 0, end: 0.25 } }));
    assert.equal(places.length, 12, "the line is laid in and holds");
    near(places[10][1], -1, 0.002, "lower end");
  });

  test("a cut cord goes on from its memory as in one long request", (): void => {
    const whole = simulate({ changes: [line], interval: { start: 0, end: 1.25 } });
    const first = simulate({ changes: [line] });
    const second = simulate({ changes: [line], interval: { start: 1, end: 1.25 }, start: first.end });
    assert.equal(second.loose[0][0].from, undefined, "its points are those of the block before");
    assert.deepEqual(last(second), last(whole));
    assert.deepEqual(second.end, whole.end);
  });

  test("a cut cord keeps its mesh in a request with other holds", (): void => {
    const whole = simulate({ changes: [line], interval: { start: 0, end: 1.25 } });
    const { end } = simulate({ changes: [line] });
    // The hold begins after both requests, so it changes what a memory belongs to and nothing else.
    const other: Partial<IProps> = {
      changes: [line], interval: { start: 1, end: 1.25 }, led: [{ body: 5, link: 0, material: null, solid: null, move: move([0, 0, 0]) }],
      holds: [{
        statement: 3, during: { start: 50, end: 100 }, turns: false, breaks: null, directions: Float64Array.of(1, 0, 0, 0, 1, 0, 0, 0, 1),
        a: { type: "points", body: 0, part: 0, points: Uint32Array.of(0), weights: Float64Array.of(1) },
        b: { type: "link", body: 5, link: 0, at: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } } },
      }],
    };
    const second = simulate({ ...other, start: end.map((state) => hand(state, true)) });
    assert.deepEqual([second.loose[0][0].points, second.events.length], [13, 0]);
    const wanted = last(whole);
    for (const [point, place] of last(second).entries()) for (const [axis, value] of place.entries()) near(value, wanted[point][axis], 0.003, `point ${point}`);
  });

  test("a cut that was not reached ends with the clock and the statements that it belongs to", (): void => {
    const { end } = simulate({ changes: [line], interval: { start: 0, end: 0.25 } });
    const start = end.map((state) => hand(state, false));
    const kept = simulate({ start });
    assert.deepEqual([last(kept).length, kept.events.length], [12, 0]);
    near(last(kept)[10][1], -1, 0.002, "lower end");
    // A statement that has the same number by chance is another cut.
    const { events } = simulate({ start, changes: [line] });
    assert.deepEqual(events.map(({ kind, statement }) => [kind, statement]), [["parted", 5]]);
  });

  test("a cord that was never cut hands on no memory", (): void => {
    const { end: [state] } = simulate({ interval: { start: 0, end: 0.1 } });
    const { memory, ...rest } = hand(state, true);
    const { memory: _memory, ...before } = state;
    assert.equal(memory.length, 0);
    assert.deepEqual(rest, before);
  });

  test("a mesh that its rig does not declare is dropped and told, and one that it declares goes on in silence", (): void => {
    const [state] = simulate({ changes: [line], interval: { start: 0, end: 1 } }).end;
    const kept = hand(state, false);
    // The first point of its first cell comes from a point that the cord of eleven does not have.
    const [size, count, corners, cells] = kept.memory;
    assert.deepEqual([size + 1, count], [kept.memory.length, 13]);
    const strange = kept.memory.slice();
    strange[7 + corners + cells] = 11;
    const asked = { interval: { start: 1, end: 1.05 } };
    assert.equal(last(simulate({ ...asked, start: [kept] })).length, 13);
    const read = ask({ ...asked, start: [{ ...kept, memory: strange }] });
    assert.ok(!read.success);
    assert.deepEqual(read.errors.map(({ kind, value }) => [kind, value])[0], ["conflict", [0, 0]]);
  });

  test("a hold keeps the part on which it is", (): void => {
    const places = last(simulate({
      changes: [line], led: [{ body: 5, link: 0, material: null, solid: null, move: move([0, -1, 0]) }],
      holds: [{
        statement: 3, during: { start: -1, end: 100 }, turns: false, breaks: null, directions: Float64Array.of(1, 0, 0, 0, 1, 0, 0, 0, 1),
        a: { type: "points", body: 0, part: 0, points: Uint32Array.of(10), weights: Float64Array.of(1) },
        b: { type: "link", body: 5, link: 0, at: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } } },
      }],
    }));
    near(places[0][1], 0, 0.001, "upper end");
    near(places[10][1], -1, 0.001, "lower end");
  });

  test("a line that goes past the cord cuts nothing and is told", (): void => {
    const read = ask({ changes: [{ ...line, path: Float64Array.of(-0.1, -2, 0, 0.1, -2, 0) }] });
    assert.ok(!read.success);
    assert.deepEqual(read.errors.map(({ kind }) => kind), ["missed"]);
    assert.equal(last(read.value).length, 11);
  });
});
