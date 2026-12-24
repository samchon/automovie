import { AutoMovieGeometryMath as Math3 } from "@automovie/geometry";
import type { IAutoMovieStagingResult } from "@automovie/interface";

import type { AutoMoviePhysicsLooseSimulation } from "../../services/AutoMoviePhysicsLooseSimulation";
import { STATE } from "../free-flight/STATE";
import { writeRoot } from "../free-flight/writeRoot";
import { refuseInfluence } from "../influence/refuseInfluence";
import { HELD } from "./HELD";
import type { ILooseCase } from "./ILooseCase";
import type { ILooseSpot } from "./ILooseSpot";
import type { ILooseState } from "./ILooseState";
import { LOOSE } from "./LOOSE";
import { MOMENTA } from "./MOMENTA";
import { SPOTS } from "./SPOTS";
import { createState } from "./createState";
import { namePart } from "./namePart";
import { readHinge } from "./readHinge";
import { readStartBases } from "./readStartBases";

/** Numbers with which every memory begins. */
const HEAD: number = 10;

/** Numbers of one point at which solids touch. */
const SPOT: number = 11;

/** One part with how many points or links it has. */
interface IAsked {
  readonly part: AutoMoviePhysicsLooseSimulation.IPart;
  readonly places: number;
  readonly speeds: number;
}

/**
 * Read the state from which a request goes on.
 *
 * A state without a memory tells places and speeds alone. One with a memory goes on as if
 * there had been one request, and belongs to the same solids, holds and parts.
 */
export function unpackMemory(
  one: ILooseCase,
  states: readonly AutoMoviePhysicsLooseSimulation.IState[],
): IAutoMovieStagingResult<ILooseState> {
  const { cords, masses, solids, holds, gives, rigids: bodies, joints, groups, coordinates, props: { interval: { start: second } } } = one;
  const asked: readonly IAsked[] = [
    ...cords.map(({ part, count }) => ({ part, places: 3 * count, speeds: 3 * count })), ...groups.map(({ part, count }) => ({ part, places: 7 * count, speeds: 6 * count })),
  ];
  const given: AutoMoviePhysicsLooseSimulation.IState[] = [];
  for (const { part, places, speeds } of asked) {
    const own = states.find((state) => state.part.body === part.body && state.part.loose === part.loose && state.part.link === part.link);
    const name: readonly number[] = part.loose === null ? [part.body] : [part.body, part.loose];
    if (!own)
      return refuseInfluence(LOOSE, "missing", name, "a state of each part", `The begin of ${namePart(part)} is not given.`, "Give a state for it, or let everything settle.");
    if (own.rest && own.rest.length !== (part.loose === null ? 0 : places))
      return refuseInfluence(LOOSE, "range", [...name, own.rest.length], part.loose === null ? "no rest shape for links" : `${places} numbers`, `The state of ${namePart(part)} brings a rest shape that does not fit it.`, "Give three numbers for each point of a part, and none for links.");
    if (own.places.length !== places || own.speeds.length !== speeds)
      return refuseInfluence(LOOSE, "range", [own.places.length, own.speeds.length], `${places} numbers for the places and ${speeds} for the speeds`, `The state of ${namePart(part)} does not fit it.`, "Give three numbers for each point, or place, attitude and both speeds of each link.");
    given.push(own);
  }
  const known: number = given.filter(({ memory }) => memory.length > 0).length;
  if (known > 0 && known < given.length)
    return refuseInfluence(LOOSE, "conflict", [known, given.length], "a memory for every part or for none", `${known} of ${given.length} parts bring a memory.`, "Give all states as one request handed them out, or leave every memory empty.");

  const places: Float64Array = new Float64Array(3 * masses.length);
  const speeds: Float64Array = new Float64Array(3 * masses.length);
  const shapes: Float64Array = one.rest.slice();
  for (const [cord, { first }] of cords.entries()) {
    places.set(given[cord].places, 3 * first);
    speeds.set(given[cord].speeds, 3 * first);
    const { rest: shape } = given[cord];
    if (shape) shapes.set(shape, 3 * first);
  }
  const rigids: Float64Array = new Float64Array(STATE * bodies.length);
  const radians: number = Math3.radians(1);
  for (const [group, { first, count, part }] of groups.entries()) {
    const own: AutoMoviePhysicsLooseSimulation.IState = given[cords.length + group];
    for (let k: number = 0; k < count; ++k) {
      const root: Float64Array = new Float64Array(STATE);
      root.set(own.places.subarray(7 * k, 7 * k + 7), 0);
      const size: number = Math.sqrt(root[3] ** 2 + root[4] ** 2 + root[5] ** 2 + root[6] ** 2);
      if (!(size > 0))
        return refuseInfluence(LOOSE, "range", [part.body, k], "an attitude", `The state of ${namePart(part)} has an attitude whose four numbers are 0.`, "Give a unit quaternion behind each place.");
      for (let axis: number = 3; axis < 7; ++axis) root[axis] /= size;
      root.set([...own.speeds.subarray(6 * k, 6 * k + 6)].map((value, axis) => (axis < 3 ? value : radians * value)), 7);
      rigids.set(writeRoot(bodies[first + k].shape, second, root, -1), STATE * (first + k));
    }
  }
  const turns: Float64Array = new Float64Array(coordinates);
  for (const { first, freedoms } of joints) turns.set(freedoms.map(({ rest }) => rest), first);
  if (known === 0) {
    const read: readonly (readonly number[])[] = joints.map((joint) => readHinge(one, joint, rigids, turns, second, "right").reading.values);
    for (const [joint, { first }] of joints.entries()) turns.set(read[joint], first);
    return { success: true, value: createState(one, { places, speeds, rigids, turns }, second, readStartBases(one, shapes, second)) };
  }

  const state: ILooseState = createState(one, { places, speeds, rigids, turns }, second, one.rest);
  const [attitudes, attitudesBefore]: readonly Float64Array[] = [0, 1].map(() => new Float64Array(4 * gives.length));
  const [before, past, rates, rest, bases]: readonly Float64Array[] = [0, 1, 2, 3, 4].map(() => new Float64Array(3 * masses.length));
  const [rigidsNow, rigidsBefore, rigidsRest]: readonly Float64Array[] = [0, 1, 2].map(() => new Float64Array(rigids.length));
  const [momenta, momentaBefore]: readonly Float64Array[] = [0, 1].map(() => new Float64Array(MOMENTA * bodies.length));
  const [turnsNow, turnsBefore, grips]: readonly Float64Array[] = [0, 1, 2].map(() => new Float64Array(coordinates));
  const joined: number = gives.length + HELD * holds.length;
  const loosed: Set<number> = new Set();
  const spots: ILooseSpot[] = [];
  for (const [number, { part, memory }] of given.entries()) {
    const gone: number = memory[7];
    let at: number = HEAD;
    function take(length: number): Float64Array {
      at += length;
      return memory.subarray(at - length, at);
    }
    const wrong = refuseInfluence(LOOSE, "conflict", [memory[5], memory[6], memory[8], memory[9]], `${solids.length} solids, ${holds.length} holds, ${masses.length} points and ${bodies.length} rigid bodies`, `The state of ${namePart(part)} was handed out by a request with other solids, holds or parts.`, "Go on with the same lists, or leave the memory empty.");
    if (memory[5] !== solids.length || memory[6] !== holds.length || memory[8] !== masses.length || memory[9] !== bodies.length) return wrong;
    const [step, calm, level, give, since] = memory;
    Object.assign(state, { step, calm, level, give, since });
    const parted: ReadonlySet<number> = new Set(take(gone));
    for (const [hold, { statement }] of holds.entries()) state.parted[hold] = Number(parted.has(statement));
    state.bonds.set(take(4 * holds.length));
    state.pulls.set(take(HELD * holds.length), gives.length);

    if (number < cords.length) {
      const { first, count, start, pieces } = cords[number];
      const slots: number = (count + pieces) * solids.length;
      if (memory.length !== at + 15 * count + 10 * pieces + 5 * slots) return wrong;
      for (const all of [before, past, rates, rest, bases]) all.set(take(3 * count), 3 * first);
      state.lengths.set(take(pieces), start);
      state.pulls.set(take(pieces), start);
      for (const all of [attitudes, attitudesBefore]) all.set(take(4 * pieces), 4 * start);
      for (const [from, length] of [[first, count], [masses.length + start, pieces]]) state.marks.set(take(length * solids.length), from * solids.length);
      for (const [from, length] of [[first, count], [masses.length + start, pieces]]) state.anchors.set(take(3 * length * solids.length), 3 * from * solids.length);
      for (const [from, length] of [[first, count], [masses.length + start, pieces]]) state.sunk.set(take(length * solids.length), from * solids.length);
      continue;
    }
    const { first, count, joint, joints: hinges, coordinate, coordinates: own } = groups[number - cords.length];
    if (memory.length < at + (3 * STATE + 2 * MOMENTA + 6) * count + HELD * hinges + 3 * own + 2) return wrong;
    for (const all of [rigidsNow, rigidsBefore]) all.set(take(STATE * count), STATE * first);
    for (const all of [momenta, momentaBefore]) all.set(take(MOMENTA * count), MOMENTA * first);
    state.gains.set(take(6 * count), 6 * first);
    rigidsRest.set(take(STATE * count), STATE * first);
    state.pulls.set(take(HELD * hinges), joined + HELD * joint);
    for (const all of [turnsNow, turnsBefore, grips]) all.set(take(own), coordinate);
    for (const pair of take(take(1)[0])) loosed.add(pair);
    const touching: number = take(1)[0];
    if (memory.length !== at + SPOT * touching) return wrong;
    for (let spot: number = 0; spot < touching; ++spot) {
      const [a, b, id, kind, x, y, z, u, v, w, sunk] = take(SPOT);
      spots.push({ a, b, id, kind: SPOTS[kind], slip: [x, y, z], foot: [u, v, w], sunk });
    }
  }
  return {
    success: true,
    value: {
      ...state, before, past, rates, rest, bases, attitudes, attitudesBefore, rigids: rigidsNow, rigidsBefore, rigidsRest, momenta, momentaBefore,
      turns: turnsNow, turnsBefore, grips, loosed, spots,
    },
  };
}
