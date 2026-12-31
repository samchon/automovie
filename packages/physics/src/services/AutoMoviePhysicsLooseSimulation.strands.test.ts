import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";
import type { IAutoMovieResolvedRig, IAutoMovieStagedCurve } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMoviePhysicsLooseSimulation } from "./AutoMoviePhysicsLooseSimulation";

type IProps = AutoMoviePhysicsLooseSimulation.IProps;
type IEnd = AutoMoviePhysicsLooseSimulation.IEnd;
type IState = AutoMoviePhysicsLooseSimulation.IState;
type IStrand = AutoMoviePhysicsLooseSimulation.IStrand;

describe("Ways that are never longer than a length, and ends made of several places", (): void => {
  const zero = { x: 0, y: 0, z: 0 }, still = { x: 0, y: 0, z: 0, w: 1 };
  const always = { start: -1, end: 100 };
  function rigOf(mass: number): IAutoMovieResolvedRig {
    return {
      rig: {
        type: "rig", id: "one", materials: [],
        links: [{ id: "root", solids: [], mass: { mass, centre: zero, moments: { x: mass, y: mass, z: mass }, products: zero } }],
      },
      digest: "one", links: [{ id: "root", parent: -1, last: 0, joint: -1, first: -1, count: 0 }],
      coordinates: [], sites: [], shares: [], couplings: [], ends: [], carriers: [], symmetries: [], mass: null,
    };
  }
  function free(body: number, mass: number): IProps["bodies"][number] {
    return { body, loose: [], pieces: null, shape: [], rig: rigOf(mass) };
  }
  function at(body: number, place: readonly number[], speed: readonly number[] = [0, 0, 0]): IState {
    return { part: { body, link: null, loose: null }, places: Float64Array.of(...place, 0, 0, 0, 1), speeds: Float64Array.of(...speed, 0, 0, 0), rest: null, memory: new Float64Array(0) };
  }
  function curve(kind: IAutoMovieStagedCurve["kind"], values: readonly number[]): IAutoMovieStagedCurve {
    return { kind, width: values.length as 1 | 3 | 4, times: Float64Array.of(-1, 100), coefficients: Float64Array.from(values.flatMap((value) => [value, 0, 0, 0])) };
  }
  const world: IProps["led"][number] = { body: 9, link: 0, solid: null, material: null, move: { place: curve("place", [0, 0, 0]), attitude: curve("attitude", [0, 0, 0, 1]) } };
  function on(body: number, x: number = 0, y: number = 0, z: number = 0): IEnd {
    return { type: "link", body, link: 0, at: { position: { x, y, z }, rotation: still } };
  }
  function strand(a: IEnd, b: IEnd, length: number, more: Partial<IStrand> = {}): IStrand {
    return { statement: 3, during: always, a, b, over: [], length: curve("scalar", [length]), breaks: null, ...more };
  }
  function simulate(props: Pick<IProps, "bodies" | "start"> & Partial<IProps>): AutoMoviePhysicsLooseSimulation.ISimulated {
    const read = AutoMoviePhysicsLooseSimulation.simulate({
      led: [world], holds: [], contacts: [], changes: [], laws: [], gravity: { x: 0, y: -9, z: 0 },
      tolerance: { distance: 0.001, angle: 0.1, time: 0.001 }, interval: { start: 0, end: 1 }, most: 1e12, ...props,
    });
    assert.ok(read.success, read.success ? "" : read.errors[0].reason);
    return read.value;
  }
  function near(found: number, wanted: number, most: number, what: string): void {
    assert.ok(Math.abs(found - wanted) <= most, `${what}: ${found} instead of ${wanted}`);
  }

  test("a taut strand stays at rest between stored samples until a fractional release", (): void => {
    const release: number = 1.846;
    const length: number = 0.864804;
    const result = simulate({
      bodies: [free(0, 2)], start: [at(0, [0, 5, 0])],
      gravity: { ...zero, y: -9.81 }, interval: { start: 0, end: 2.4 },
      strands: [strand(on(9, 0, 5.5), on(0), length, { during: { start: 0, end: release } })],
    });
    const place = result.pieces[0]!.place!;
    // Bound each cubic on the resting interval by its four Bernstein control values.
    for (let i: number = 0; i + 1 < place.times.length; ++i) {
      const from: number = place.times[i]!;
      const start: number = Math.max(from, 0.85);
      const end: number = Math.min(place.times[i + 1]!, release);
      if (end <= start) continue;
      const offset: number = 12 * i + 4;
      for (const t of [start, end]) {
        const y: number = AutoMovieGeometryCubicPieceOperations.cubicValue(place.coefficients, offset, t - from);
        const rate: number = AutoMovieGeometryCubicPieceOperations.cubicRate(place.coefficients, offset, t - from);
        const control: number = y + (t === start ? end - start : start - end) * rate / 3;
        near(y, 5.5 - length, 0.001, "resting height");
        near(control, 5.5 - length, 0.001, "interior height");
      }
    }
    assert.ok(place.times.includes(release));
    const dt: number = 2.4 - release;
    near(result.end[0]!.places[1]!, 5.5 - length - 9.81 * dt * dt / 2, 0.001, "fall after release");
  });

  test("a slack way does nothing, and a taut one holds what falls", (): void => {
    const bodies = [free(0, 2)], strands = [strand(on(0), on(9), 2)];
    // It falls 1.125 m in half a second, and 2 m need two thirds of one.
    const fall = simulate({ bodies, strands, start: [at(0, [0, 0, 0])], interval: { start: 0, end: 0.5 } });
    near(fall.end[0].places[1], -1.125, 2e-3, "height while it is slack");
    assert.ok(fall.loads.length === 0 || fall.loads.every(({ force }) => force.coefficients.every((value) => value === 0)));
    const held = simulate({ bodies, strands, start: [at(0, [0, 0, 0])], interval: { start: 0, end: 2 } });
    near(held.end[0].places[1], -2, 2e-3, "height while it is taut");
    near(held.end[0].speeds[1], 0, 1e-2, "speed while it is taut");
  });

  test("two bodies on one way over two places move as their weights ask", (): void => {
    const { end } = simulate({
      bodies: [free(0, 2), free(1, 1)], start: [at(0, [-0.5, 0, 0]), at(1, [0.5, 0, 0])], interval: { start: 0, end: 0.5 },
      strands: [strand(on(0), on(1), 7, { over: [on(9, -0.5, 3), on(9, 0.5, 3)] })],
    });
    // The heavier one sinks with a third of the free fall.
    near(end[0].places[1], -0.375, 5e-3, "height of the heavy one");
    near(end[1].places[1], 0.375, 5e-3, "height of the light one");
  });

  test("two bodies that a way stops go on with their common speed", (): void => {
    const { end } = simulate({
      bodies: [free(0, 1), free(1, 3)], gravity: zero, start: [at(0, [1, 0, 0], [1, 0, 0]), at(1, [0, 0, 0])], strands: [strand(on(0), on(1), 1.5)],
    });
    for (const [body, { speeds }] of end.entries()) near(speeds[0], 0.25, 1e-2, `speed of body ${body}`);
  });

  test("a way parts at the pull that it bears", (): void => {
    const strands = [strand(on(0), on(9), 1, { breaks: 10 })];
    const { end, events } = simulate({ bodies: [free(0, 2)], strands, start: [at(0, [0, -1, 0])] });
    assert.deepEqual(events.map(({ kind, statement }) => [kind, statement]), [["parted", 3]]);
    assert.ok(end[0].places[1] < -4, `It is at ${end[0].places[1]}`);
  });

  test("an end between two bodies carries what hangs on it by its weights", (): void => {
    const all: Float64Array = Float64Array.of(1, 0, 0, 0, 1, 0, 0, 0, 1);
    const between: IEnd = { type: "made", at: { position: zero, rotation: still }, members: [{ end: on(0), weight: 3 }, { end: on(1), weight: 1 }] };
    const { end } = simulate({
      bodies: [free(0, 1), free(1, 1), free(2, 1)], gravity: zero, start: [at(0, [0, 0, 0]), at(1, [4, 0, 0]), at(2, [1, 0, 0], [0, 1, 0])],
      holds: [{ statement: 4, during: always, a: on(2), b: between, directions: all, turns: false, breaks: null }],
    });
    // An impulse `J` between them leaves the third with `1 - J`, and the others with `3 J / 4` and `J / 4`.
    const impulse: number = 1 / (1 + 9 / 16 + 1 / 16);
    for (const [body, wanted] of [(3 * impulse) / 4, impulse / 4, 1 - impulse].entries()) near(end[body].speeds[1], wanted, 1e-2, `speed of body ${body}`);
  });
});
