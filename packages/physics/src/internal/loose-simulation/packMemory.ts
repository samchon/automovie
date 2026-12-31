import { AutoMovieGeometryMath } from "@automovie/geometry";

import type { AutoMoviePhysicsLooseSimulation } from "../../services/AutoMoviePhysicsLooseSimulation";
import { STATE } from "../free-flight/STATE";
import { writeRoot } from "../free-flight/writeRoot";
import { HELD } from "./HELD";
import type { ILooseCase } from "./ILooseCase";
import type { ILooseCord } from "./ILooseCord";
import type { ILooseSpot } from "./ILooseSpot";
import type { ILooseState } from "./ILooseState";
import { MOMENTA } from "./MOMENTA";
import { SPOTS } from "./SPOTS";
import { packLaps } from "./packLaps";
import { packMarks } from "./packMarks";
import { packMesh } from "./packMesh";
import { packSwept } from "./packSwept";
import { readBase } from "./readBase";

/**
 * Write the state of each part made of points, free root and part of loose joints as the contract hands it on.
 *
 * That of a part made of points begins with its mesh. Then every memory has nine numbers, the statements of the holds and ties that let go, what the
 * holds keep and pull, what the relations between coordinates pull, and what the ties that may let go remember. The same head stands in each of them, so that each part tells of what
 * request it is.
 *
 * Then such a part holds the last place and speed of each point, the place of its rest and the
 * place on its rest shape. A cord holds the length and the pull of each piece, and how it was turned now and one
 * step before. Then come the marks, the anchors and the free depths of its points and pieces that are not
 * nothing, what small steps keep where a sheet or a volume is among the parts, and last the places at which it touches a cord.
 *
 * Rigid bodies hold their states about their centres of mass now and one step before, both
 * momenta, the place of their rest, what their joints pull, and the
 * coordinates of these now, before and where friction holds them, and where a drive is at its bound. Behind them stand the pairs
 * of solids that were let go, and the points at which their solids touch. Only groups that
 * used the gravity approximation append rows of child offset, frequency and rate error.
 */
export function packMemory(
  one: ILooseCase,
  state: ILooseState,
  second: number,
): readonly AutoMoviePhysicsLooseSimulation.IState[] {
  const { matters, cords, masses, solids, holds, gives, rigids: bodies, groups, joints: hinges, relations } = one;
  const shape: Float64Array = readBase(one, state.bases, second);
  const count: number = solids.length;
  // A loop of a rig has no statement. Its state tells it by the number of its coupling.
  const gone: readonly number[] = holds.flatMap(({ statement }, hold) => (state.parted[hold] > 0 && statement >= 0 ? [statement] : [])).concat(
    state.gone,
  );
  const joined: number = gives.length + HELD * holds.length;
  const head: readonly number[] = [
    state.step,
    Number(state.jumped),
    state.give,
    state.since,
    count,
    holds.length,
    gone.length,
    masses.length,
    bodies.length,
    ...gone,
    ...state.bonds,
    ...state.pulls.subarray(gives.length, joined),
    ...state.pulls.subarray(joined + HELD * hinges.length, joined + HELD * hinges.length + relations.length),
    ...state.ties.flatMap(({ states, rig }, pose) => (rig === one.poses[pose].rig ? [] : states.flatMap((
      { engaged, at, caught },
    ) => [Number(engaged), at, Number(caught !== null), caught ?? 0]))),
  ];
  const lines = matters.map((
    matter,
    number,
  ): AutoMoviePhysicsLooseSimulation.IState => {
    const { part, first, count: own } = matter;
    const { start, pieces }: Pick<ILooseCord, "start" | "pieces"> = number < cords.length ? cords[number] : { start: gives.length, pieces: 0 };
    function points(all: Float64Array): Float64Array {
      return all.slice(3 * first, 3 * (first + own));
    }
    const items: readonly number[] = [
      ...Array.from({ length: own }, (_, point) => first + point), ...Array.from({ length: pieces }, (
        _,
        piece,
      ) => masses.length + start + piece),
    ];
    const [now, declared]: readonly Float64Array[] = [points(shape), points(one.rest)];
    return {
      part, places: points(state.places), speeds: points(state.speeds), rest: now.some((
        value,
        k,
      ) => value !== declared[k]) ? now : null,
      memory: Float64Array.from([
        ...packMesh(matter), ...head, ...points(state.before), ...points(state.past), ...points(state.rest), ...points(state.bases),
        ...state.lengths.subarray(start, start + pieces), ...state.pulls.subarray(start, start + pieces),
        ...state.attitudes.subarray(4 * start, 4 * (start + pieces)), ...state.attitudesBefore.subarray(4 * start, 4 * (start + pieces)),
        ...packMarks(state, items, count),
        ...(one.guides.length > 0 && number < cords.length
          ? [one.guides.length, ...packMarks({ marks: state.guideMarks }, items, one.guides.length)]
          : []),
        ...(state.swept ? packSwept(one, state.swept, number) : []),
        ...packLaps(one, state.laps, number),
      ]),
    };
  });
  const degrees: number = AutoMovieGeometryMath.degrees(1);
  return [...lines, ...groups.map((
    { index, part, first, count: own, joint, joints, coordinate, coordinates },
  ): AutoMoviePhysicsLooseSimulation.IState => {
    const roots: readonly Float64Array[] = Array.from({ length: own }, (_, k) =>
      writeRoot(bodies[first + k].shape, second, state.rigids.subarray(STATE * (first + k), STATE * (first + k + 1)), 1));
    function take(all: Float64Array, size: number): Float64Array {
      return all.subarray(size * first, size * (first + own));
    }
    function turns(all: Float64Array): Float64Array {
      return all.subarray(coordinate, coordinate + coordinates);
    }
    function owns(solid: number): boolean {
      return solids[solid].rigid >= first && solids[solid].rigid < first + own;
    }
    const loosed: readonly number[] = [...state.loosed].filter((pair) => owns(Math.floor(pair / count))).sort((
      a,
      b,
    ) => a - b);
    const spots: readonly ILooseSpot[] = state.spots.filter(({ a }) => owns(a));
    const errors: number[] = [];
    if (joints && state.swingErrors)
      for (let k: number = 0; k < own; ++k) {
        const error = state.swingErrors.get(first + k);
        if (error !== undefined) errors.push(k, error?.frequency ?? 0, error?.speed ?? 0);
      }
    const parted = hinges.slice(joint, joint + joints).flatMap((
      { child, freedoms, off },
    ) => (off ? [{ link: bodies[child].link, values: Float64Array.from(off.values, (
      value,
      k,
    ) => (freedoms[k].turns ? degrees * value : value)) }] : []));
    const opened: readonly number[] = holds.flatMap(({ loop }, hold) => (loop?.index === index && state.parted[hold] > 0 ? [loop.coupling] : []));
    return {
      ...(parted.length > 0 ? { parted } : {}),
      ...(opened.length > 0 ? { opened } : {}),
      part, rest: null,
      places: Float64Array.from(roots.flatMap((root) => [...root.subarray(0, 7)])),
      speeds: Float64Array.from(roots.flatMap((root) => [...root.subarray(7)].map((
        value,
        k,
      ) => (k < 3 ? value : degrees * value)))),
      memory: Float64Array.from([
        ...head, ...take(state.rigids, STATE), ...take(state.rigidsBefore, STATE), ...take(state.momenta, MOMENTA), ...take(state.momentaBefore, MOMENTA),
        ...take(state.rigidsRest, STATE), ...state.pulls.subarray(joined + HELD * joint, joined + HELD * (joint + joints)),
        ...turns(state.turns), ...turns(state.turnsBefore), ...turns(state.grips), ...turns(state.sides),
        loosed.length, ...loosed, spots.length, ...spots.flatMap((
          { a, b, id, kind, slip, foot, sunk, slides },
        ) => [a, b, id, SPOTS.indexOf(kind), ...slip, ...foot, sunk, Number(slides)]),
        ...(errors.length ? [errors.length / 3, ...errors] : []),
      ]),
    };
  })];
}
