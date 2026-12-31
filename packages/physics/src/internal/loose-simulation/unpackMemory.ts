import {
  AutoMovieGeometryMath,
  AutoMovieGeometryRigRoomOperations,
} from "@automovie/geometry";

import type { AutoMoviePhysicsLooseSimulation } from "../../services/AutoMoviePhysicsLooseSimulation";
import { STATE } from "../free-flight/STATE";
import { writeRoot } from "../free-flight/writeRoot";
import { HELD } from "./HELD";
import type { IJointSwing } from "./IJointSwing";
import type { ILooseCase } from "./ILooseCase";
import type { ILooseFresh } from "./ILooseFresh";
import type { ILooseLap } from "./ILooseLap";
import type { ILooseSpot } from "./ILooseSpot";
import type { ILooseState } from "./ILooseState";
import type { ILooseSwept } from "./ILooseSwept";
import type { IMemoryReader } from "./IMemoryReader";
import { MOMENTA } from "./MOMENTA";
import { SPOTS } from "./SPOTS";
import { carrySpeeds } from "./carrySpeeds";
import { createMemoryReader } from "./createMemoryReader";
import { createState } from "./createState";
import { layStart } from "./layStart";
import { namePart } from "./namePart";
import { readHinge } from "./readHinge";
import { prepareRootReads } from "./prepareRootReads";
import { readSpeed } from "./readSpeed";
import { readStartBases } from "./readStartBases";
import { unpackLaps } from "./unpackLaps";
import { unpackMesh } from "./unpackMesh";
import { unpackSwept } from "./unpackSwept";

/** Numbers with which every memory begins, behind the mesh of a part made of points. */
const HEAD: number = 9;

/** Numbers of one point at which solids touch, of what one point or piece keeps against a solid, and of what a tie remembers. */
const [SPOT, MARK, TIE]: readonly [number, number, number] = [12, 6, 4];

/**
 * Read the state from which a request goes on.
 *
 * A state without a memory, or with the mesh of a part alone, tells places and speeds alone. One with a memory goes on as if
 * there had been one request, and belongs to the same solids, holds and parts. When it does not,
 * only its places and speeds count. A part made of points without a state that fits begins as its rig lays it, with the
 * speed of what holds it, or else of the root of its body. A part without a memory begins with an empty memory of its own while
 * the others keep theirs.
 */
export function unpackMemory(
  one: ILooseCase,
  states: readonly AutoMoviePhysicsLooseSimulation.IState[],
): IBegun {
  const { report, matters, masses, rigids: bodies, joints, groups, holds, coordinates, props: { bodies: bodiesOf, interval: { start: second } } } = one;
  const asked: readonly IAsked[] = [
    ...matters.map(({ part, count }) => ({ part, places: 3 * count, speeds: 3 * count })),
    ...groups.map(({ part, count }) => ({ part, places: 7 * count, speeds: 6 * count })),
  ];
  const knownParts: Map<number, Map<number | null, Set<number | null>>> = new Map();
  const markKnown = ({ body, loose, link }: AutoMoviePhysicsLooseSimulation.IPart): void => {
    let byLoose = knownParts.get(body);
    if (!byLoose) {
      byLoose = new Map();
      knownParts.set(body, byLoose);
    }
    let byLink = byLoose.get(loose);
    if (!byLink) {
      byLink = new Set();
      byLoose.set(loose, byLink);
    }
    byLink.add(link);
  };
  const isKnown = ({ body, loose, link }: AutoMoviePhysicsLooseSimulation.IPart): boolean =>
    knownParts.get(body)?.get(loose)?.has(link) ?? false;
  for (let i: number = 0; i < asked.length; ++i) markKnown(asked[i]!.part);
  for (let i: number = 0; i < one.carried.length; ++i) markKnown(one.carried[i]!.part);

  // Single linear pass over supplied states: deterministic first-wins for duplicates,
  // and collect unknown parts in declaration order without copying asked/carried arrays.
  const byPart: Map<number, Map<number | null, Map<number | null, AutoMoviePhysicsLooseSimulation.IState>>> = new Map();
  const unknownParts: AutoMoviePhysicsLooseSimulation.IPart[] = [];
  for (let i: number = 0; i < states.length; ++i) {
    const state: AutoMoviePhysicsLooseSimulation.IState = states[i]!;
    const part: AutoMoviePhysicsLooseSimulation.IPart = state.part;
    if (!isKnown(part)) {
      unknownParts.push(part);
      continue;
    }
    let byLoose = byPart.get(part.body);
    if (!byLoose) {
      byLoose = new Map();
      byPart.set(part.body, byLoose);
    }
    let byLink = byLoose.get(part.loose);
    if (!byLink) {
      byLink = new Map();
      byLoose.set(part.loose, byLink);
    }
    if (!byLink.has(part.link)) byLink.set(part.link, state);
  }
  const findState = ({ body, loose, link }: AutoMoviePhysicsLooseSimulation.IPart): AutoMoviePhysicsLooseSimulation.IState | undefined =>
    byPart.get(body)?.get(loose)?.get(link);

  let hasOpened: boolean = false;
  const given: readonly (AutoMoviePhysicsLooseSimulation.IState | null)[] = asked.map(
    ({ part, places, speeds }, number) => {
      const own = findState(part);
      const name: readonly number[] = part.loose === null
        ? [part.body]
        : [part.body, part.loose];
      if (!own) {
        // The shape in which matter begins is stated by its rig. Where a body begins follows from nothing.
        if (number < matters.length) return null;
        report.tell(
          "missing",
          name,
          "a state of each part",
          `The begin of ${namePart(part)} is not given. It begins as its rig lays it.`,
          "Give a state for it, or let everything settle.",
        );
        return null;
      }
      if (own.places.length !== places || own.speeds.length !== speeds) {
        report.tell(
          "range",
          [own.places.length, own.speeds.length],
          `${places} numbers for the places and ${speeds} for the speeds`,
          `The state of ${namePart(part)} does not fit it. It begins as its rig lays it.`,
          "Give three numbers for each point, or place, attitude and both speeds of each link.",
        );
        return null;
      }
      if (own.opened !== undefined && own.opened.length > 0) hasOpened = true;
      if (own.rest && own.rest.length !== (part.loose === null ? 0 : places)) {
        report.tell(
          "range",
          [...name, own.rest.length],
          part.loose === null
            ? "no rest shape for links"
            : `${places} coordinates`,
          `The state of ${namePart(part)} brings a rest shape that does not fit it. It keeps that of its rig.`,
          "Give three numbers for each point of a part, and none for links.",
        );
        return { ...own, rest: null };
      }
      return own;
    },
  );
  for (let i: number = 0; i < unknownParts.length; ++i) {
    const part = unknownParts[i]!;
    report.tell(
      "reference",
      part.loose === null ? [part.body] : [part.body, part.loose],
      "a part of this request",
      `The state of ${namePart(part)} belongs to nothing that is moved here. It is left out.`,
      "Name a part that is listed.",
    );
  }

  const rigids: Float64Array = new Float64Array(STATE * bodies.length);
  const radians: number = AutoMovieGeometryMath.radians(1);
  for (const [group, { first, count, part }] of groups.entries()) {
    const own: AutoMoviePhysicsLooseSimulation.IState | null = given[matters.length +
      group];
    if (!own) continue;
    for (let k: number = 0; k < count; ++k) {
      const root: Float64Array = new Float64Array(STATE);
      root.set(own.places.subarray(7 * k, 7 * k + 7), 0);
      const qx: number = root[3]!;
      const qy: number = root[4]!;
      const qz: number = root[5]!;
      const qw: number = root[6]!;
      const maxQ: number = Math.max(
        Math.abs(qx),
        Math.abs(qy),
        Math.abs(qz),
        Math.abs(qw),
      );
      if (maxQ > 0 && maxQ < Infinity) {
        const sx: number = qx / maxQ;
        const sy: number = qy / maxQ;
        const sz: number = qz / maxQ;
        const sw: number = qw / maxQ;
        const size: number = Math.sqrt(sx * sx + sy * sy + sz * sz + sw * sw);
        root[3] = sx / size;
        root[4] = sy / size;
        root[5] = sz / size;
        root[6] = sw / size;
      } else {
        report.tell(
          "range",
          [part.body, k],
          "an attitude",
          `The state of ${namePart(part)} has an attitude whose four numbers are 0. It begins upright.`,
          "Give a unit quaternion behind each place.",
        );
        root[3] = 0;
        root[4] = 0;
        root[5] = 0;
        root[6] = 1;
      }
      root.set(
        [...own.speeds.subarray(6 * k, 6 * k + 6)].map(
          (value, axis) => (axis < 3 ? value : radians * value),
        ),
        7,
      );
      rigids.set(
        writeRoot(bodies[first + k].shape, second, root, -1),
        STATE * (first + k),
      );
    }
  }
  // Asked only for what has no state of its own, on the free bodies that have one.
  const laid = given.includes(null)
    ? layStart({ ...one, report: report.open() }, second, {
        rigids,
        isKnown: (group) => given[matters.length + group] !== null,
      })
    : null;
  if (laid)
    for (const [group, { first, count }] of groups.entries())
      if (given[matters.length + group] === null)
        rigids.set(laid.rigids.subarray(STATE * first, STATE * (first + count)), STATE * first);
  const places: Float64Array = laid
    ? laid.places.slice()
    : new Float64Array(3 * masses.length);
  const speeds: Float64Array = new Float64Array(3 * masses.length);
  const shapes: Float64Array = one.rest.slice();
  for (const [matter, { first }] of matters.entries()) {
    const own: AutoMoviePhysicsLooseSimulation.IState | null = given[matter];
    if (!own) continue;
    places.set(own.places, 3 * first);
    speeds.set(own.speeds, 3 * first);
    if (own.rest) shapes.set(own.rest, 3 * first);
  }
  const turns: Float64Array = new Float64Array(coordinates);
  for (const { first, freedoms, off } of joints)
    turns.set(off?.values ?? freedoms.map(({ rest }) => rest), first);
  if (matters.some((_, number) => given[number] === null)) {
    const { speeds: led, held } = carrySpeeds(
      one,
      createState(one, { places, speeds, rigids, turns }, second, one.rest),
      second,
    );
    const rootOf: (index: number) => Float64Array | null = prepareRootReads(one, rigids, second, "right");
    for (const [number, { index, first, count }] of matters.entries()) {
      if (given[number] !== null) continue;
      const root: Float64Array | null = held.has(number) ? null : rootOf(index);
      for (let at: number = 3 * first; at < 3 * (first + count); at += 3)
        speeds.set(root ? readSpeed(root, places.subarray(at, at + 3)) : led.subarray(at, at + 3), at);
    }
  }
  /** Leave open the loops that opened before. */
  function open(state: ILooseState): ILooseState {
    if (!hasOpened) return state;
    const openedByBody: Map<number, Set<number>> = new Map();
    for (let i: number = 0; i < given.length; ++i) {
      const own = given[i];
      if (!own || own.opened === undefined || own.opened.length === 0) continue;
      let set = openedByBody.get(own.part.body);
      if (!set) {
        set = new Set();
        openedByBody.set(own.part.body, set);
      }
      for (let j: number = 0; j < own.opened.length; ++j)
        set.add(own.opened[j]!);
    }
    for (const [hold, { loop }] of holds.entries())
      if (loop && openedByBody.get(bodiesOf[loop.index]!.body)?.has(loop.coupling))
        state.parted[hold] = 1;
    return state;
  }

  const read: readonly (readonly number[])[] = joints.map(
    (joint) => joint.off?.values ?? readHinge(one, joint, rigids, turns, second, "right").reading.values,
  );
  for (const [joint, { first }] of joints.entries())
    turns.set(read[joint], first);
  const startBases: Float64Array = readStartBases(one, shapes, second);
  const fresh = (): ILooseState =>
    createState(one, { places, speeds, rigids, turns }, second, startBases);

  const memories: readonly Float64Array[] = given.map((own, number) => {
    const memory: Float64Array = own?.memory ?? new Float64Array(0);
    // A mesh alone has served when the request was prepared, and tells nothing of the last steps.
    return number < matters.length && unpackMesh(memory)?.memory.length === 0 ? new Float64Array(0) : memory;
  });
  if (memories.some(({ length }) => length > 0)) {
    const known: number = memories.filter(({ length }) => length > 0).length;
    const state: ILooseState | null = readMemory(one, fresh(), memories);
    if (state) {
      // A newly laid part has no previous step and has not rested before this second.
      const freshMatters: Set<number> = new Set();
      for (let m: number = 0; m < matters.length; ++m)
        if (memories[m].length === 0) freshMatters.add(m);
      const freshGroups: Set<number> = new Set();
      for (let g: number = 0; g < groups.length; ++g)
        if (memories[matters.length + g].length === 0) freshGroups.add(g);
      const mixed: ILooseState = known < memories.length
        ? { ...state, step: 0, jumped: false, since: second }
        : state;
      return {
        state: open(mixed),
        begins: false,
        fresh: { matters: freshMatters, groups: freshGroups },
      };
    }
    report.tell(
      "conflict",
      [known, memories.length],
      "memories of a request with the same solids, holds and parts",
      "The states were handed out by a request with other solids, holds or parts. They go on with their places and speeds alone.",
      "Give states as one request handed them out, or leave their memories empty.",
    );
  }
  // A rejected continuation can still carry an approximated pose. Preserve
  // the conflict and its fresh state, but never infer an unspent allowance.
  const initial: ILooseState = open(fresh());
  if (memories.some(({ length }) => length > 0) && joints.length)
    initial.swingErrors = new Map(joints.map(({ child }) => [child, null] as const));
  return {
    state: initial,
    begins: true,
    fresh: {
      matters: new Set(matters.map((_, index) => index)),
      groups: new Set(groups.map((_, index) => index)),
    },
  };
}

/** One part with how many numbers its state has. */
interface IAsked {
  readonly part: AutoMoviePhysicsLooseSimulation.IPart;
  readonly places: number;
  readonly speeds: number;
}

/** Where a request goes on. */
interface IBegun {
  readonly state: ILooseState;

  /** Whether it comes without a memory, so that its places have to be brought to what is firm. */
  readonly begins: boolean;

  /** Which individual parts brought no memory and must run initial overlap and shape setup. */
  readonly fresh: ILooseFresh;
}

/**
 * Read the memory of every part that brings one into a state, leaving newly laid parts with their fresh state.
 *
 * @param state The fresh state with the places, speeds, bases and turns. What of the memory is written in it counts
 *   only when a state is returned.
 * @returns `null` when a memory does not fit the request.
 */
function readMemory(
  one: ILooseCase,
  state: ILooseState,
  memories: readonly Float64Array[],
): ILooseState | null {
  const { matters, cords, masses, solids, holds, gives, rigids: bodies, groups, joints, relations } = one;
  const attitudes: Float64Array = state.attitudes.slice();
  const attitudesBefore: Float64Array = state.attitudesBefore.slice();
  const before: Float64Array = state.before.slice();
  const past: Float64Array = state.past.slice();
  const rest: Float64Array = state.rest.slice();
  const bases: Float64Array = state.bases.slice();
  const rigidsNow: Float64Array = state.rigids.slice();
  const rigidsBefore: Float64Array = state.rigidsBefore.slice();
  const rigidsRest: Float64Array = state.rigidsRest.slice();
  const momenta: Float64Array = state.momenta.slice();
  const momentaBefore: Float64Array = state.momentaBefore.slice();
  const turnsNow: Float64Array = state.turns.slice();
  const turnsBefore: Float64Array = state.turnsBefore.slice();
  const grips: Float64Array = state.grips.slice();
  const sides: Float64Array = state.sides.slice();
  const joined: number = gives.length + HELD * holds.length;
  const loosed: Set<number> = new Set();
  const spots: ILooseSpot[] = [];
  const swingErrors: Map<number, IJointSwing.IError | null> = new Map();
  const laps: ILooseLap[] = [];
  const readers: (IMemoryReader | null)[] = [];
  for (const [number, whole] of memories.entries()) {
    if (whole.length === 0) {
      readers.push(null);
      continue;
    }
    // The request was prepared with these meshes already.
    const own = number < matters.length ? unpackMesh(whole) : { memory: whole };
    const read = own &&
      (number < matters.length ? unpackLaps(own.memory) : { memory: whole, laps: [] });
    if (!read) return null;
    const { memory } = read;
    laps.push(...read.laps);
    if (memory.length < HEAD) return null;
    if (
      memory[4] !== solids.length ||
      memory[5] !== holds.length ||
      memory[7] !== masses.length ||
      memory[8] !== bodies.length
    )
      return null;
    const reader: IMemoryReader = createMemoryReader(memory);
    const { take, rows }: IMemoryReader = reader;
    readers.push(reader);
    const [step, jumped, give, since, , , gone] = take(HEAD);
    Object.assign(state, { step, jumped: jumped > 0, give, since });
    const parted: ReadonlySet<number> = new Set(take(gone));
    const [bonds, pulls, bound]: readonly Float64Array[] = [
      take(4 * holds.length),
      take(HELD * holds.length),
      take(relations.length),
    ];
    state.ties = state.ties.map((ties, pose) => {
      const { rig } = one.poses[pose];
      if (ties.rig === rig) return ties;
      const all: Float64Array = take(TIE * rig.couplings.length);
      const states: readonly AutoMovieGeometryRigRoomOperations.ITieState[] = rig.couplings.map((_, tie) => {
        const [engaged, at, catches, caught] = all.subarray(TIE * tie, TIE * (tie + 1));
        return { engaged: engaged > 0, at, caught: catches > 0 ? caught : null };
      });
      return { states, rig: AutoMovieGeometryRigRoomOperations.engageTies(rig, states) };
    });

    if (number < matters.length) {
      const { first, count } = matters[number];
      for (const all of [before, past, rest, bases])
        all.set(take(3 * count), 3 * first);
      if (number < cords.length) {
        const { start, pieces } = cords[number];
        state.lengths.set(take(pieces), start);
        state.pulls.set(take(pieces), start);
        for (const all of [attitudes, attitudesBefore])
          all.set(take(4 * pieces), 4 * start);
      }
      for (const [slot, mark, x, y, z, sunk] of rows(MARK)) {
        if (slot < 0 || slot >= (masses.length + gives.length) * solids.length)
          return null;
        state.marks.set(slot, { mark, anchor: [x, y, z], sunk });
      }
      if (one.guides.length > 0 && number < cords.length) {
        if (take(1)[0] !== one.guides.length) return null;
        for (const [slot, mark, x, y, z, sunk] of rows(MARK)) {
          if (slot < 0 || slot >= (masses.length + gives.length) * one.guides.length)
            return null;
          state.guideMarks.set(slot, { mark, anchor: [x, y, z], sunk });
        }
      }
    } else {
      const { first, count, joint, joints: hinges, coordinate, coordinates: own } = groups[number -
        matters.length];
      for (const all of [rigidsNow, rigidsBefore])
        all.set(take(STATE * count), STATE * first);
      for (const all of [momenta, momentaBefore])
        all.set(take(MOMENTA * count), MOMENTA * first);
      rigidsRest.set(take(STATE * count), STATE * first);
      state.pulls.set(take(HELD * hinges), joined + HELD * joint);
      for (const all of [turnsNow, turnsBefore, grips, sides])
        all.set(take(own), coordinate);
      for (const [pair] of rows(1)) loosed.add(pair);
      for (const [a, b, id, kind, x, y, z, u, v, w, sunk, slides] of rows(SPOT))
        spots.push({ a, b, id, kind: SPOTS[kind], slip: [x, y, z], foot: [u, v, w], sunk, slides: slides > 0 });
      // Older groups end after spots. A pair of zeroes means that an intervening
      // stepped solve made the previous scalar bound unusable.
      if (hinges && !reader.fits()) {
        const errors: readonly Float64Array[] = rows(3);
        if (!errors.length) return null;
        for (const [offset, frequency, speed] of errors) {
          if (!Number.isInteger(offset) || offset < 0 || offset >= count ||
            swingErrors.has(first + offset) ||
            !(frequency >= 0 && frequency < Infinity && speed >= 0 && speed < Infinity) ||
            (frequency === 0 && speed !== 0)) return null;
          swingErrors.set(first + offset, frequency === 0 ? null : { frequency, speed });
        }
      }
    }
    // Every memory holds the same of the holds and relations, so the last one counts.
    for (const [hold, { statement }] of holds.entries())
      state.parted[hold] =
      Number(parted.has(statement));
    state.gone =
      [...parted].filter((statement) => holds.every((hold) => hold.statement !== statement));
    state.bonds.set(bonds);
    state.pulls.set(pulls, gives.length);
    state.pulls.set(bound, joined + HELD * joints.length);
  }
  const swept: ILooseSwept | null = state.swept &&
    unpackSwept(one, readers.slice(0, matters.length), state.swept);
  if (!readers.every((reader) => reader === null || reader.fits())) return null;
  return {
    ...state,
    swept,
    before,
    past,
    rest,
    bases,
    attitudes,
    attitudesBefore,
    rigids: rigidsNow,
    rigidsBefore,
    rigidsRest,
    momenta,
    momentaBefore,
    turns: turnsNow,
    turnsBefore,
    ...(swingErrors.size ? { swingErrors } : {}),
    grips,
    sides,
    loosed,
    spots,
    laps,
  };
}
