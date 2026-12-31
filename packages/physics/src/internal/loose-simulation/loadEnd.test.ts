import { AutoMovieGeometryQuaternion, AutoMovieGeometryVector3 } from "@automovie/geometry";
import type { IAutoMovieQuaternion, IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { createFindingReport } from "../findings/createFindingReport";
import { STATE } from "../free-flight/STATE";
import { FRAME } from "../influence/FRAME";
import { prepareFrameRule } from "../influence/prepareFrameRule";
import { writeStillFrame } from "../influence/writeStillFrame";
import type { ILooseEnd } from "./ILooseEnd";
import type { ILooseEndReading } from "./ILooseEndReading";
import type { ILooseRigid } from "./ILooseRigid";
import { createStillMove } from "./createStillMove";
import { gripEnd } from "./gripEnd";
import { loadEnd } from "./loadEnd";
import { readEnd } from "./readEnd";
import { readFrameTurn } from "./readFrameTurn";
import { readGrips } from "./readGrips";

describe("An end that is made of others", (): void => {
  let state: number = 11;
  const draw = (size: number = 1): number => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return size * (state / 2147483648 - 1);
  };
  const vector = (size: number = 1): IAutoMovieVector3 => ({ x: draw(size), y: draw(size), z: draw(size) });
  const list = ({ x, y, z }: IAutoMovieVector3): [number, number, number] => [x, y, z];
  const dot = (a: readonly number[], b: readonly number[]): number => a.reduce((sum, value, k) => sum + value * b[k], 0);
  /** A turn of less than 60 degrees, so that three of them have one mean. */
  const turn = (): IAutoMovieQuaternion => AutoMovieGeometryQuaternion.normalize({ x: draw(0.25), y: draw(0.25), z: draw(0.25), w: 1 });
  const NONE: Omit<ILooseEnd, "own"> = { points: [], weights: [], mover: -1, rigid: -1, shift: -1, index: -1 };
  const COUNT: number = 3;
  const rigids: readonly ILooseRigid[] = Array.from({ length: COUNT }, (_, body) => ({
    index: body, body, link: 0, mass: 1, outside: null, reach: 1,
    shape: { firm: true, stands: (): boolean => true, read: (_second: number, out: Float64Array): void => { out.fill(0); } },
  }));
  const empty: Float64Array = new Float64Array(0);

  function still(position: IAutoMovieVector3, rotation: IAutoMovieQuaternion): Float64Array {
    const frame: Float64Array = new Float64Array(FRAME);
    writeStillFrame({ position, rotation }, frame, 0);
    return frame;
  }
  function make(members: readonly { readonly end: ILooseEnd; readonly weight: number }[]): ILooseEnd {
    return { ...NONE, own: still(vector(), turn()), made: { statement: 1, members, rule: prepareFrameRule(undefined, members.map(({ weight }) => weight)) } };
  }
  /** Places of all bodies, and how each goes on. */
  interface IDraft {
    readonly places: readonly IAutoMovieVector3[];
    readonly turns: readonly IAutoMovieQuaternion[];
    readonly speeds: readonly IAutoMovieVector3[];
    readonly spins: readonly IAutoMovieVector3[];
  }
  function statesAt({ places, turns, speeds, spins }: IDraft, second: number): Float64Array {
    const states: Float64Array = new Float64Array(STATE * COUNT);
    for (let body: number = 0; body < COUNT; ++body) {
      const { x, y, z } = AutoMovieGeometryVector3.scale(spins[body], second / 2);
      const { x: a, y: b, z: c, w } = AutoMovieGeometryQuaternion.normalize(AutoMovieGeometryQuaternion.multiply(AutoMovieGeometryQuaternion.normalize({ x, y, z, w: 1 }), turns[body]));
      states.set([...list(AutoMovieGeometryVector3.add(places[body], AutoMovieGeometryVector3.scale(speeds[body], second))), a, b, c, w, ...list(speeds[body]), ...list(spins[body])], STATE * body);
    }
    return states;
  }

  test("moves with its grips, and its loads do the work of the push on it", (): void => {
    for (let number: number = 0; number < 100; ++number) {
      const one = { movers: [], shifts: [], rigids, distance: 0.001, report: createFindingReport("loadEnd") };
      const [first, second, third]: readonly ILooseEnd[] = [0, 1, 2].map((rigid) => ({ ...NONE, rigid, own: still(vector(), turn()) }));
      const end: ILooseEnd = make([{ end: first, weight: 0.3 }, { end: make([{ end: second, weight: 0.8 }, { end: third, weight: 0.2 }]), weight: 0.7 }]);
      // The mean of attitudes turns exactly as its carriers do where these turn alike.
      const spun: IAutoMovieVector3 = vector();
      const draft: IDraft = {
        places: rigids.map(() => vector()), turns: rigids.map(() => turn()), speeds: rigids.map(() => vector()), spins: rigids.map(() => spun),
      };
      const [step, now]: [number, Float64Array] = [1e-4, statesAt(draft, 0)];
      const [before, after]: readonly ILooseEndReading[] = [-step, step].map((at) => readEnd(one, end, empty, statesAt(draft, at), 0));
      const known = readEnd(one, end, empty, now, 0);
      const { place } = known;
      assert.equal(known.parts!.inner[1]!.parts!.inner.length, 2);
      const goes: number[] = place.map((_, axis) => (after.place[axis] - before.place[axis]) / (2 * step));
      const [[a, b, c, d], [x, y, z, w]] = [readFrameTurn(before.frame!), readFrameTurn(after.frame!)];
      const change: IAutoMovieQuaternion = AutoMovieGeometryQuaternion.multiply({ x, y, z, w }, { x: -a, y: -b, z: -c, w: d });
      const spin: IAutoMovieVector3 = AutoMovieGeometryVector3.scale({ x: change.x, y: change.y, z: change.z }, 1 / (change.w * step));

      // A place beside the end goes with it.
      const spot: [number, number, number] = [place[0] + draw(), place[1] + draw(), place[2] + draw()];
      const [force, moment]: readonly IAutoMovieVector3[] = [vector(), vector()];
      const lever: IAutoMovieVector3 = { x: spot[0] - place[0], y: spot[1] - place[1], z: spot[2] - place[2] };
      const wanted: number = dot(list(force), list(AutoMovieGeometryVector3.add({ x: goes[0], y: goes[1], z: goes[2] }, AutoMovieGeometryVector3.cross(spin, lever)))) + dot(list(moment), list(spin));

      const system = { points: [], rigids: [0, 1, 2] };
      const grips: number = readGrips(gripEnd(one, system, end, 1, spot, empty, now, 0).grips, [...list(force), ...list(moment)])
        .reduce((sum, { node, numbers }) => sum + dot(numbers, [...list(draft.speeds[node]), ...list(draft.spins[node])]), 0);
      assert.ok(Math.abs(grips - wanted) < 1e-6, `grips ${number}: ${grips} instead of ${wanted}`);

      const loads = loadEnd(one, end, { statement: 1, force: list(force), moment: list(moment), point: spot }, empty, now, 0);
      assert.deepEqual(loadEnd(one, end, { statement: 1, force: list(force), moment: list(moment), point: spot }, empty, now, 0, known), loads);
      const work: number = loads.reduce((sum, { rigid, force: push, moment: turns = [0, 0, 0], point }) => {
        const arm: IAutoMovieVector3 = AutoMovieGeometryVector3.subtract({ x: point[0], y: point[1], z: point[2] }, draft.places[rigid]);
        return sum + dot(push, list(AutoMovieGeometryVector3.add(draft.speeds[rigid], AutoMovieGeometryVector3.cross(draft.spins[rigid], arm)))) + dot(turns, list(draft.spins[rigid]));
      }, 0);
      assert.ok(Math.abs(work - wanted) < 1e-6, `loads ${number}: ${work} instead of ${wanted}`);

      // The shares add up to the push, and their moments about the origin of the world to its own.
      const about = (point: readonly number[], push: readonly number[], turns: readonly number[]): number[] =>
        list(AutoMovieGeometryVector3.add({ x: turns[0], y: turns[1], z: turns[2] }, AutoMovieGeometryVector3.cross({ x: point[0], y: point[1], z: point[2] }, { x: push[0], y: push[1], z: push[2] })));
      for (const axis of [0, 1, 2]) {
        const [push, whole]: [number, number] = [
          loads.reduce((sum, load) => sum + load.force[axis], 0), loads.reduce((sum, load) => sum + about(load.point, load.force, load.moment ?? [0, 0, 0])[axis], 0),
        ];
        assert.ok(Math.abs(push - list(force)[axis]) < 1e-12 && Math.abs(whole - about(spot, list(force), list(moment))[axis]) < 1e-9, `sum ${number}/${axis}`);
      }
      assert.deepEqual(one.report.findings, []);
    }
  });

  test("turns with what carries it as its rule says, however unlike that turns", (): void => {
    for (let number: number = 0; number < 100; ++number)
      for (const kind of ["mean", "aimed", "mass", "carried", "aligned"] as const) {
        const target: Float64Array = still(AutoMovieGeometryVector3.add({ x: 5, y: 0, z: 0 }, vector()), turn());
        const origin: Float64Array = still(AutoMovieGeometryVector3.add({ x: -3, y: 2, z: 1 }, vector()), turn());
        const one = {
          movers: [
            { body: 9, link: 0, move: createStillMove(target, 0) },
            { body: 10, link: 0, move: createStillMove(origin, 0) },
          ],
          shifts: [], rigids, distance: 0.001, report: createFindingReport("loadEnd"),
        };
        const on = (rigid: number): ILooseEnd => ({ ...NONE, rigid, own: still(vector(), turn()) });
        const led = (mover: number): ILooseEnd => ({ ...NONE, mover, own: still(vector(0), { x: 0, y: 0, z: 0, w: 1 }) });
        const weights: readonly number[] = kind === "carried"
          ? [0, 0, 1]
          : kind === "aimed" || kind === "aligned"
            ? [1, 0]
            : [0.3, 0.7];
        const ends: readonly ILooseEnd[] = kind === "carried"
          ? [led(0), led(1), on(0)]
          : kind === "aimed" || kind === "aligned"
            ? [on(0), led(0)]
            : [on(0), on(1)];
        const rule = kind === "mean"
          ? undefined
          : kind === "aimed"
            ? ({ type: "aimed", axis: { x: 1, y: 0, z: 0 }, upright: null } as const)
            : ({ type: kind } as const);
        const end: ILooseEnd = {
          ...NONE, own: still(vector(), turn()),
          made: {
            statement: 1, members: ends.map((member, k) => ({ end: member, weight: weights[k] })),
            rule: prepareFrameRule(rule, weights),
          },
        };
        const draft: IDraft = { places: rigids.map(() => vector()), turns: rigids.map(() => turn()), speeds: rigids.map(() => vector()), spins: rigids.map(() => vector()) };
        const [step, now]: [number, Float64Array] = [1e-4, statesAt(draft, 0)];
        const [before, after]: readonly ILooseEndReading[] = [-step, step].map((at) => readEnd(one, end, empty, statesAt(draft, at), 0));
        const { place } = readEnd(one, end, empty, now, 0);
        const [[a, b, c, d], [x, y, z, w]] = [readFrameTurn(before.frame!), readFrameTurn(after.frame!)];
        const change: IAutoMovieQuaternion = AutoMovieGeometryQuaternion.multiply({ x, y, z, w }, { x: -a, y: -b, z: -c, w: d });
        const spin: IAutoMovieVector3 = AutoMovieGeometryVector3.scale({ x: change.x, y: change.y, z: change.z }, 1 / (change.w * step));
        const goes: number[] = place.map((_, axis) => (after.place[axis] - before.place[axis]) / (2 * step));
        const [force, moment]: readonly IAutoMovieVector3[] = [vector(), vector()];
        // The source of the wanted work is the movement of the frame alone, found from two places of its carriers.
        const wanted: number = dot(list(force), goes) + dot(list(moment), list(spin));
        const grips: number = readGrips(gripEnd(one, { points: [], rigids: [0, 1, 2] }, end, 1, place, empty, now, 0).grips, [...list(force), ...list(moment)])
          .reduce((sum, { node, numbers }) => sum + dot(numbers, [...list(draft.speeds[node]), ...list(draft.spins[node])]), 0);
        assert.ok(Math.abs(grips - wanted) < 1e-5, `${kind} ${number}: ${grips} instead of ${wanted}`);
        const work: number = loadEnd(one, end, { statement: 1, force: list(force), moment: list(moment), point: [place[0], place[1], place[2]] }, empty, now, 0)
          .reduce((sum, { rigid, force: push, moment: turns = [0, 0, 0], point }) => {
            const arm: IAutoMovieVector3 = AutoMovieGeometryVector3.subtract({ x: point[0], y: point[1], z: point[2] }, draft.places[rigid]);
            return sum + dot(push, list(AutoMovieGeometryVector3.add(draft.speeds[rigid], AutoMovieGeometryVector3.cross(draft.spins[rigid], arm)))) + dot(turns, list(draft.spins[rigid]));
          }, 0);
        assert.ok(Math.abs(work - wanted) < 1e-5, `loads of ${kind} ${number}: ${work} instead of ${wanted}`);
      }
  });

  test("carried and aligned virtual work holds at offset points and aligned ignores pure moments", (): void => {
    for (let number: number = 0; number < 50; ++number) {
      const target: Float64Array = still(AutoMovieGeometryVector3.add({ x: 4, y: -1, z: 2 }, vector()), turn());
      const origin: Float64Array = still(AutoMovieGeometryVector3.add({ x: -2, y: 3, z: -1 }, vector()), turn());
      const one = {
        movers: [
          { body: 9, link: 0, move: createStillMove(target, 0) },
          { body: 10, link: 0, move: createStillMove(origin, 0) },
        ],
        shifts: [], rigids, distance: 0.001, report: createFindingReport("loadEnd"),
      };
      const on = (rigid: number): ILooseEnd => ({ ...NONE, rigid, own: still(vector(), turn()) });
      const led = (mover: number): ILooseEnd => ({ ...NONE, mover, own: still(vector(0), { x: 0, y: 0, z: 0, w: 1 }) });
      const draft: IDraft = { places: rigids.map(() => vector()), turns: rigids.map(() => turn()), speeds: rigids.map(() => vector()), spins: rigids.map(() => vector()) };
      const [step, now]: [number, Float64Array] = [1e-4, statesAt(draft, 0)];
      const system = { points: [], rigids: [0, 1, 2] };

      for (const kind of ["carried", "aligned"] as const) {
        const weights: readonly number[] = kind === "carried" ? [0, 0, 1] : [1, 0];
        const members: readonly { readonly end: ILooseEnd; readonly weight: number }[] = kind === "carried"
          ? [{ end: led(0), weight: 0 }, { end: led(1), weight: 0 }, { end: on(0), weight: 1 }]
          : [{ end: on(0), weight: 1 }, { end: led(0), weight: 0 }];
        const end: ILooseEnd = {
          ...NONE, own: still(vector(), turn()),
          made: { statement: 1, members, rule: prepareFrameRule({ type: kind }, weights) },
        };
        const [before, after]: readonly ILooseEndReading[] = [-step, step].map((at) => readEnd(one, end, empty, statesAt(draft, at), 0));
        const { place } = readEnd(one, end, empty, now, 0);
        const goes: number[] = place.map((_, axis) => (after.place[axis] - before.place[axis]) / (2 * step));
        const [[a, b, c, d], [x, y, z, w]] = [readFrameTurn(before.frame!), readFrameTurn(after.frame!)];
        const change: IAutoMovieQuaternion = AutoMovieGeometryQuaternion.multiply({ x, y, z, w }, { x: -a, y: -b, z: -c, w: d });
        const spin: IAutoMovieVector3 = AutoMovieGeometryVector3.scale({ x: change.x, y: change.y, z: change.z }, 1 / (change.w * step));
        const spot: [number, number, number] = [place[0] + draw(), place[1] + draw(), place[2] + draw()];
        const lever: IAutoMovieVector3 = { x: spot[0] - place[0], y: spot[1] - place[1], z: spot[2] - place[2] };
        const [force, moment]: readonly IAutoMovieVector3[] = [vector(), vector()];
        const wanted: number = dot(list(force), list(AutoMovieGeometryVector3.add({ x: goes[0], y: goes[1], z: goes[2] }, AutoMovieGeometryVector3.cross(spin, lever)))) + dot(list(moment), list(spin));

        const grips: number = readGrips(gripEnd(one, system, end, 1, spot, empty, now, 0).grips, [...list(force), ...list(moment)])
          .reduce((sum, { node, numbers }) => sum + dot(numbers, [...list(draft.speeds[node]), ...list(draft.spins[node])]), 0);
        assert.ok(Math.abs(grips - wanted) < 1e-5, `offset grips ${kind} ${number}: ${grips} instead of ${wanted}`);

        const loads = loadEnd(one, end, { statement: 1, force: list(force), moment: list(moment), point: spot }, empty, now, 0);
        assert.ok(loads.every((load) => load.rigid === 0 && load.mover === -1), `only active carrier receives load for ${kind}`);
        const work: number = loads.reduce((sum, { rigid, force: push, moment: turns = [0, 0, 0], point }) => {
          const arm: IAutoMovieVector3 = AutoMovieGeometryVector3.subtract({ x: point[0], y: point[1], z: point[2] }, draft.places[rigid]);
          return sum + dot(push, list(AutoMovieGeometryVector3.add(draft.speeds[rigid], AutoMovieGeometryVector3.cross(draft.spins[rigid], arm)))) + dot(turns, list(draft.spins[rigid]));
        }, 0);
        assert.ok(Math.abs(work - wanted) < 1e-5, `offset loads ${kind} ${number}: ${work} instead of ${wanted}`);

        if (kind === "aligned") {
          const pureMomentGrips = readGrips(gripEnd(one, system, end, 1, spot, empty, now, 0).grips, [0, 0, 0, ...list(moment)]);
          for (const entry of pureMomentGrips)
            assert.ok(entry.numbers.every((value) => Math.abs(value) < 1e-12), `aligned rotational grip must vanish`);
          const pureMomentLoads = loadEnd(one, end, { statement: 1, force: [0, 0, 0], moment: list(moment), point: spot }, empty, now, 0);
          for (const load of pureMomentLoads) {
            assert.ok(load.force.every((value) => Math.abs(value) < 1e-12), `aligned pure-moment force must vanish`);
            assert.ok((load.moment ?? [0, 0, 0]).every((value) => Math.abs(value) < 1e-12), `aligned pure-moment torque must vanish`);
          }
        }
      }
      assert.deepEqual(one.report.findings, []);
    }
  });
});
