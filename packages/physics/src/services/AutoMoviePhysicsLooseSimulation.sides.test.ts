import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";
import type { IAutoMovieResolvedRig, IAutoMovieRigMaterial, IAutoMovieRigSolid, IAutoMovieStagedCurve } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMoviePhysicsLooseSimulation } from "./AutoMoviePhysicsLooseSimulation";

type IProps = AutoMoviePhysicsLooseSimulation.IProps;
type IBody = AutoMoviePhysicsLooseSimulation.IBody;
type IContact = AutoMoviePhysicsLooseSimulation.IContact;
type IState = AutoMoviePhysicsLooseSimulation.IState;

describe("Touches that change one side alone, and touches of single solids", (): void => {
  const zero = { x: 0, y: 0, z: 0 }, still = { x: 0, y: 0, z: 0, w: 1 };
  const always = { start: -1, end: 100 };
  const glass: IAutoMovieRigMaterial = { id: "glass", friction: 0, restitution: 0 };
  const RADIUS: number = 0.1;
  function ball(id: string): IAutoMovieRigSolid {
    return { kind: "sphere", id, material: "glass", radius: RADIUS, transform: { position: zero, rotation: still } };
  }
  function rigOf(solids: readonly IAutoMovieRigSolid[], mass: number): IAutoMovieResolvedRig {
    const moment: number = 0.4 * mass * RADIUS * RADIUS;
    return {
      rig: {
        type: "rig", id: "one", materials: [glass],
        links: [{ id: "root", solids, mass: { mass, centre: zero, moments: { x: moment, y: moment, z: moment }, products: zero } }],
      },
      digest: "one", links: [{ id: "root", parent: -1, last: 0, joint: -1, first: -1, count: 0 }],
      coordinates: [], sites: [], shares: [], couplings: [], ends: [], carriers: [], symmetries: [], mass: null,
    };
  }
  function free(body: number, mass: number): IBody {
    return { body, loose: [], pieces: null, shape: [], rig: rigOf([ball("ball")], mass) };
  }
  function at(body: number, place: readonly number[], speed: readonly number[]): IState {
    return { part: { body, link: null, loose: null }, places: Float64Array.of(...place, 0, 0, 0, 1), speeds: Float64Array.of(...speed, 0, 0, 0), rest: null, memory: new Float64Array(0) };
  }
  function simulate(props: Pick<IProps, "bodies" | "start"> & Partial<IProps>): AutoMoviePhysicsLooseSimulation.ISimulated {
    const read = AutoMoviePhysicsLooseSimulation.simulate({
      led: [], holds: [], contacts: [], changes: [], laws: [], gravity: zero,
      tolerance: { distance: 0.001, angle: 0.1, time: 0.001 }, interval: { start: 0, end: 1 }, most: 1e12, ...props,
    });
    assert.ok(read.success, read.success ? "" : read.errors[0].reason);
    return read.value;
  }
  function near(found: number, wanted: number, most: number, what: string): void {
    assert.ok(Math.abs(found - wanted) <= most, `${what}: ${found} instead of ${wanted}`);
  }

  // The first ball comes with 1 m/s, and both meet at 0.4 s. Of a rebound of 1 the speed against each other turns round.
  for (const [moves, first, second] of [["a", -1, 0], ["b", 1, 2]] as const)
    test(`where only "${moves}" answers the other ball goes on as it did, whatever both weigh`, (): void => {
      const contact: IContact = {
        statement: 3, a: [{ body: 0, link: null, loose: null }], b: [{ body: 1, link: null, loose: null }], during: always, moves,
        response: { type: "meets", restitution: 1 }, resists: null, breaks: null,
      };
      const { end, events } = simulate({ bodies: [free(0, 1), free(1, 5)], contacts: [contact], start: [at(0, [0, 0, 0], [1, 0, 0]), at(1, [0.4 + 2 * RADIUS, 0, 0], [0, 0, 0])] });
      near(end[0].speeds[0], first, 1e-3, "speed of the first ball");
      near(end[1].speeds[0], second, 1e-3, "speed of the second ball");
      near(end[0].places[0], 0.4 + 0.6 * first, 2e-3, "place of the first ball");
      near(end[1].places[0], 0.4 + 2 * RADIUS + 0.6 * second, 2e-3, "place of the second ball");
      assert.deepEqual(events.map(({ kind, statement }) => [kind, statement]), [["impact", 3]]);
    });

  test("a translated resting body stays at its exact place up to a one-sided impact", (): void => {
    const observed = [];
    for (const [axis, origin, sign, reverse] of [[0, 0, 1, false], [2, 0.8024038765061041, 1, true], [1, -0.81, -1, false]] as const) {
      const vector = (n: number): number[] => [0, 1, 2].map((k) => k === axis ? n : 0);
      const other = [{ body: 0, link: null, loose: null }];
      const rest = [{ body: 1, link: null, loose: null }];
      const contact: IContact = {
        statement: 7, a: reverse ? rest : other, b: reverse ? other : rest, during: always, moves: reverse ? "a" : "b",
        response: { type: "meets", restitution: 1 }, resists: null, breaks: null,
      };
      const { pieces, events, end } = simulate({
        bodies: [free(0, 1), free(1, 5)], contacts: [contact],
        start: [at(0, vector(origin - sign * (0.4 + 2 * RADIUS)), vector(sign)), at(1, vector(origin), vector(0))],
      });
      assert.deepEqual(events.map(({ kind, statement }) => [kind, statement]), [["impact", 7]]);
      const { second } = events[0];
      near(second, 0.4, 0.001, "impact second");
      const { place } = pieces[1];
      assert.ok(place);
      function sample(curve: IAutoMovieStagedCurve, time: number, side: "left" | "right") {
        const values = new Float64Array(3), rates = new Float64Array(3);
        AutoMovieGeometryCubicPieceOperations.readStagedCurve(curve, time, side, values, rates);
        return { value: values[axis], rate: rates[axis] };
      }
      const right = sample(place, second, "right");
      const left = sample(place, second, "left");
      const halfway = sample(place, second / 2, "right");
      near(right.rate, 2 * sign, 0.001, "outgoing speed");
      near(end[1].speeds[axis], 2 * sign, 0.001, "final speed");
      observed.push({ axis, origin, left, halfway, right: right.value });
    }
    assert.deepEqual(observed, observed.map(({ axis, origin }) => ({
      axis, origin, left: { value: origin, rate: 0 }, halfway: { value: origin, rate: 0 }, right: origin,
    })));
  });

  test("a led side that does not answer receives no load", (): void => {
    function curve(kind: IAutoMovieStagedCurve["kind"], values: readonly number[]): IAutoMovieStagedCurve {
      return { kind, width: values.length as 3 | 4, times: Float64Array.of(0, 100), coefficients: Float64Array.from(values.flatMap((value) => [value, 0, 0, 0])) };
    }
    const wall: IProps["led"][number] = {
      body: 9, link: 0, solid: ball("wall"), material: glass, move: { place: curve("place", [0.4 + 2 * RADIUS, 0, 0]), attitude: curve("attitude", [0, 0, 0, 1]) },
    };
    function loadsOf(moves: IContact["moves"]): readonly number[] {
      const contact: IContact = {
        statement: 3, a: [{ body: 0, link: null, loose: null }], b: [{ body: 9, link: null, loose: null }], during: always, ...(moves === undefined ? {} : { moves }),
        response: { type: "meets", restitution: 1 }, resists: null, breaks: null,
      };
      const { end, loads } = simulate({ bodies: [free(0, 1)], led: [wall], contacts: [contact], start: [at(0, [0, 0, 0], [1, 0, 0])] });
      near(end[0].speeds[0], -1, 1e-3, "speed behind the wall");
      return loads.map(({ body }) => body);
    }
    assert.deepEqual([loadsOf(undefined), loadsOf("a")], [[9], []]);
  });

  test("a ball goes through the solid that is named, and is stopped by the other one of the same link", (): void => {
    function curve(kind: IAutoMovieStagedCurve["kind"], values: readonly number[]): IAutoMovieStagedCurve {
      return { kind, width: values.length as 3 | 4, times: Float64Array.of(0, 100), coefficients: Float64Array.from(values.flatMap((value) => [value, 0, 0, 0])) };
    }
    const move: IProps["led"][number]["move"] = { place: curve("place", [0, 0, 0]), attitude: curve("attitude", [0, 0, 0, 1]) };
    function wall(id: string, x: number): IProps["led"][number] {
      return { body: 9, link: 0, move, material: glass, solid: { kind: "box", id, material: "glass", halfExtents: { x: 0.05, y: 1, z: 1 }, transform: { position: { x, y: 0, z: 0 }, rotation: still } } };
    }
    const contact: IContact = {
      statement: 3, a: [{ body: 0, link: null, loose: null }], b: [{ body: 9, link: 0, loose: null, solids: ["near"] }], during: always, response: "passes", resists: null, breaks: null,
    };
    const { end } = simulate({ bodies: [free(0, 1)], led: [wall("near", 0.4), wall("far", 1)], contacts: [contact], interval: { start: 0, end: 2 }, start: [at(0, [0, 0, 0], [1, 0, 0])] });
    // It has met nothing before the side of the far one, which keeps nothing of its speed.
    near(end[0].places[0], 1 - 0.05 - RADIUS, 2e-3, "place at the far wall");
  });
});
