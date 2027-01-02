import { AutoMovieGeometryMath } from "@automovie/geometry";

import { upperSum } from "../clearance/upperSum";
import { STATE } from "../free-flight/STATE";
import { writeRootInto } from "../free-flight/writeRootInto";
import type { IPassing } from "../influence/IPassing";
import { HELD } from "./HELD";
import type { ILooseBreaks } from "./ILooseBreaks";
import type { ILooseCase } from "./ILooseCase";
import type { ILooseHit } from "./ILooseHit";
import type { ILooseLoad } from "./ILooseLoad";
import type { ILooseMark } from "./ILooseMark";
import type { ILooseMeet } from "./ILooseMeet";
import type { ILooseNear } from "./ILooseNear";
import type { ILooseOpenLimit } from "./ILooseOpenLimit";
import type { ILooseRoll } from "./ILooseRoll";
import type { ILooseRule } from "./ILooseRule";
import type { ILooseSearch } from "./ILooseSearch";
import type { ILooseSpan } from "./ILooseSpan";
import type { ILooseSpot } from "./ILooseSpot";
import type { ILooseState } from "./ILooseState";
import type { ILooseStep } from "./ILooseStep";
import type { ILooseTies } from "./ILooseTies";
import type { ILooseTouch } from "./ILooseTouch";
import { ROUNDS } from "./ROUNDS";
import { SETTLED } from "./SETTLED";
import { dampPoints } from "./dampPoints";
import { eliminateBlocks } from "./eliminateBlocks";
import { followMeets } from "./followMeets";
import { followTies } from "./followTies";
import { isBorne } from "./isBorne";
import { keepLaps } from "./keepLaps";
import { listCouplings } from "./listCouplings";
import { listLocked } from "./listLocked";
import { findLapCrossing } from "./findLapCrossing";
import { findRigidCrossing } from "./findRigidCrossing";
import { findStepPassing } from "./findStepPassing";
import { listNearLaps } from "./listNearLaps";
import { listNearPairs } from "./listNearPairs";
import { measureWay } from "./measureWay";
import { moveRigid } from "./moveRigid";
import { placeLooseLinks } from "./placeLooseLinks";
import { prepareNearing } from "./prepareNearing";
import { pushPoints } from "./pushPoints";
import { reachesOthers } from "./reachesOthers";
import { readClamps } from "./readClamps";
import { readJointStep } from "./readJointStep";
import { readLate } from "./readLate";
import { readMomenta } from "./readMomenta";
import { readMover } from "./readMover";
import { readPairs } from "./readPairs";
import { readRigidFrame } from "./readRigidFrame";
import { readStepBegin } from "./readStepBegin";
import { readTies } from "./readTies";
import { readWetting } from "./readWetting";
import { shareLoad } from "./shareLoad";
import { squared } from "./squared";
import { turnPieces } from "./turnPieces";
import { twistCords } from "./twistCords";
import { writeBends } from "./writeBends";
import { writeCurls } from "./writeCurls";
import { writeGuides } from "./writeGuides";
import { writeHolds } from "./writeHolds";
import { writeJoints } from "./writeJoints";
import { writeLaps } from "./writeLaps";
import { writeMeets } from "./writeMeets";
import { writePulls } from "./writePulls";
import { writeRigidSpeeds } from "./writeRigidSpeeds";
import { writeRigids } from "./writeRigids";
import { writeRoots } from "./writeRoots";
import { writeTouches } from "./writeTouches";
import { writeWeights } from "./writeWeights";

/** Empty lock set shared when a case declares no locks. */
const EMPTY_LOCKED: ReadonlySet<number> = new Set();

/** Shared empty arrays/records to avoid per-round allocations when features are absent. */
const EMPTY_LOADS: readonly ILooseLoad[] = [];
const EMPTY_NUMBERS: readonly number[] = [];
const EMPTY_TOUCHES: readonly ILooseTouch[] = [];
const EMPTY_NEARS: readonly ILooseNear[] = [];
const EMPTY_HITS: readonly ILooseHit[] = [];
const EMPTY_SPOTS: readonly ILooseSpot[] = [];
const EMPTY_ROLLS: readonly ILooseRoll[] = [];
const EMPTY_F64: Float64Array = new Float64Array(0);
const EMPTY_SUNK: ReadonlyMap<Parameters<typeof writeLaps>[3][number], number> = new Map();
const EMPTY_LAPPED: ReturnType<typeof writeLaps> = { touches: [], sunk: EMPTY_SUNK };
const EMPTY_HELD: ReturnType<typeof writeHolds> = { loads: EMPTY_LOADS, depth: 0, pushed: EMPTY_NUMBERS };
const EMPTY_WOVEN: ReturnType<typeof keepLaps> = {
  laps: [],
  unlapped: [],
  strikes: false,
  turns: false,
  caught: false,
  depth: 0,
};

/** Tighter Newton displacement criterion so post-update contact forces match equilibrium. */
const SETTLED_FORCE: number = SETTLED / 256;

/**
 * Make one step of all cords and rigid bodies: places, attitudes, pulls and touches at its end
 * in one system. Sheets and volumes only go on with their speeds here, and {@link sweepMeshes} moves them behind it.
 *
 * Everything that leads is read at the end of the step, so nothing of it is predicted. The step
 * looks back over two places and two speeds. After a jump it looks back over one.
 *
 * Where a cord meets something firm its speed jumps within the step. A look back over two places
 * would carry the speed before on and throw the cord back by up to two thirds of its way in the
 * step. So this step is made anew with a look back over one, and so are the two behind it: the
 * first of them takes the rest of the speed, and only the second looks back on a speed that it left.
 *
 * A push of one second is the force that gives all of it within the step. It so spreads at once over
 * everything that is joined, and the steps behind it look back over no speed before it. What joins two sides
 * then bears the push over the time that counts as nothing, however long the step is.
 *
 * The rounds end when the places settle, and at last after a fixed number of them: the places then count as they are,
 * and the step tells what the last round still moved. In the second half of them each round whose change grows halves
 * the changes behind it, so that rounds that swing about an answer draw nearer to it.
 *
 * What may meet is listed by the speeds at the begin. Where a force or a push carries something farther than that list
 * looks and so into reach of what it left out, the step is made anew with one that looks twice as far as the way it found. What then still goes farther
 * counts in the way of the step, so it is told and never left out.
 *
 * Each round costs what the order of elimination and the pairs tell before it is made. One that
 * costs more than what is left is not begun.
 *
 * @param opens Whether solids that would strike each other push nothing yet, which finds the
 *   state in which they meet.
 * @param budget Operations that are left. They are counted down. Below 0 they are used up, and the number is what
 *   the next round lacks.
 * @param rounds Most rounds.
 * @param trapezoidal Whether it goes at the mean of the rates at both ends.
 * @param least Metres within which solids are looked for at least. Above 0 the list is not made wider again.
 * @returns The step, or `null` when the operations are used up or its conditions contradict each other.
 * @reference Hairer, Nørsett and Wanner, Solving Ordinary Differential Equations I, 2nd
 *   edition, III.5: the backward formula of second order for unequal steps.
 * @reference Moreau, Unilateral contact and dry friction in finite freedom dynamics, 1988: a step of
 *   first order takes the speed of an inelastic impact within the step, without looking for its second.
 * @reference Grigorieff, Stability of multistep-methods on variable grids, Numer. Math. 42, 1983: the
 *   greatest ratio.
 */
export function stepLoose(
  one: ILooseCase,
  span: ILooseSpan,
  from: ILooseState,
  second: number,
  end: number,
  opens: boolean,
  budget: { left: number },
  rounds: number = ROUNDS,
  trapezoidal: boolean = false,
  least: number = 0,
): ILooseStep | null {
  one.work?.debit("operations");
  // History of position, speed and joint angles, a rigid update, impulses and twists.
  // Each recursive retry has its own live workspace until it returns.
  const size: number = from.places.length + from.speeds.length + from.turns.length +
    6 + 6 * one.rigids.length + one.gives.length +
    (one.rigids.length ? 24 + 2 * STATE * one.rigids.length : 0);
  const release = one.work?.reserve(size * Float64Array.BYTES_PER_ELEMENT);
  try {
    return advance(one, span, from, second, end, opens, budget, rounds, trapezoidal, least, new Float64Array(size));
  } finally {
    release?.();
  }
}

/** Integrate one attempt using disjoint views of the step workspace. */
function advance(
  one: ILooseCase,
  span: ILooseSpan,
  from: ILooseState,
  second: number,
  end: number,
  opens: boolean,
  budget: { left: number },
  rounds: number,
  trapezoidal: boolean,
  least: number,
  scratch: Float64Array,
): ILooseStep | null {
  const { cords, masses, strung, pieces, movers, carriers, solids, rigids, holds, gives, distance, angle } = one;
  const length: number = end - second;
  const hasLocks: boolean = one.locks.length > 0;
  const locked: ReadonlySet<number> = hasLocks
    ? listLocked(one, second)
    : EMPTY_LOCKED;
  const earlier: ReadonlySet<number> = hasLocks && from.step > 0
    ? listLocked(one, second - from.step)
    : EMPTY_LOCKED;
  /** Whether a joint is locked or freed here, so that its speed jumps. */
  const switched: boolean = hasLocks &&
    from.step > 0 &&
    (earlier.size !== locked.size ||
    [...locked].some((
    coordinate,
  ) => !earlier.has(coordinate)));
  const ratio: number = !trapezoidal && from.step > 0 && !switched && length <= RATIO * from.step * (1 + SETTLED)
    ? length / from.step
    : 0;
  const isEven: boolean = !trapezoidal && ratio === 0;
  const whole: number = 1 + 2 * ratio;
  const [near, far]: [number, number] = [
    ((1 + ratio) * (1 + ratio)) / whole,
    (-ratio * ratio) / whole,
  ];
  const reach: number = trapezoidal
    ? 0.5 * length
    : (length * (1 + ratio)) / whole;
  const rateReach: number = trapezoidal ? length : reach;
  const old: Float64Array = scratch.subarray(0, from.places.length);
  const drive: Float64Array = scratch.subarray(old.length, old.length + from.speeds.length);
  if (trapezoidal) {
    for (let k: number = 0; k < old.length; ++k) {
      old[k] = from.places[k]! + reach * from.speeds[k]!;
      drive[k] = from.speeds[k]!;
    }
  } else if (far === 0) {
    old.set(from.places);
    drive.set(from.speeds);
  } else {
    for (let k: number = 0; k < old.length; ++k) {
      // The two BDF weights sum to one. Apply the second to the
      // displacement so even a large stationary coordinate stays exact.
      old[k] = from.places[k] + far * (from.before[k] - from.places[k]);
      drive[k] = near * from.speeds[k]! + far * from.past[k]!;
    }
  }
  const swung: Float64Array = scratch.subarray(old.length + drive.length, old.length + drive.length + from.turns.length);
  if (far === 0) swung.set(from.turns);
  else {
    for (let k: number = 0; k < swung.length; ++k)
      swung[k] = near * from.turns[k]! + far * from.turnsBefore[k]!;
  }
  const lengths: Float64Array = span.shape
    ? span.shape(second, end, from.lengths)
    : from.lengths;
  const base: Float64Array = span.base(end);
  const late = readLate(one, from, near, far, reach);
  // A force that jumps at the end belongs to the next step.
  const stop: number = AutoMovieGeometryMath.adjacentFloat64(end, false);

  // Beginning and current roots coexist during a round. Both conversions
  // can share the body shape and rotation matrix across its rounds.
  const offset: number = old.length + drive.length + swung.length;
  const rootStart = offset + 6 + 6 * rigids.length + gives.length;
  const shape = scratch.subarray(rootStart, rootStart + 15);
  const rotation = scratch.subarray(rootStart + 15, rootStart + 24);
  function rootRows(first: number): Float64Array[] {
    return rigids.map((_, i) => scratch.subarray(first + STATE * i, first + STATE * (i + 1)));
  }
  function fillRoots(source: Float64Array, time: number, rows: readonly Float64Array[]): void {
    for (let i = 0; i < rigids.length; ++i)
      writeRootInto(rigids[i].shape, time, source.subarray(i * STATE, (i + 1) * STATE), 1, shape, rotation, rows[i]);
  }
  const begun = rootRows(rootStart + 24);
  const roots = rootRows(rootStart + 24 + STATE * rigids.length);
  fillRoots(from.rigids, second, begun);
  const frames: [Float64Array, Float64Array][] = solids.map((
    { rigid, shift },
    solid,
  ) => {
    if (rigid < 0)
      return [readMover(movers[carriers[solid]], null, second, "right"), readMover(movers[carriers[solid]], null, end, "left")];
    const begin: Float64Array = readRigidFrame(one, from.rigids, rigid, second, shift, "right", begun[rigid]);
    return [begin, begin];
  });
  const guideFrames: [Float64Array, Float64Array][] =
    one.guides.length > 0
      ? one.guides.map(({ mover, rigid, shift }) => {
          if (rigid < 0)
            return [
              readMover(movers[mover]!, null, second, "right"),
              readMover(movers[mover]!, null, end, "left"),
            ];
          const begin: Float64Array = readRigidFrame(
            one,
            from.rigids,
            rigid,
            second,
            shift,
            "right",
            begun[rigid],
          );
          return [begin, begin];
        })
      : [];
  /** What was found of the solids that lie on each other, kept over the steps of the span. */
  const searched: Map<ILooseMeet, ILooseSearch> = span.searched ?? new Map();
  const listed = listNearPairs(
    one,
    { ...span, searched },
    from,
    frames.map(([begin]) => begin),
    second,
    length,
    { pointStart: 0, pointEnd: strung, includeRigids: true, roots: begun, least },
  );
  const pairs = listed.pairs.map(({ pair }) => pair);
  const meets: readonly ILooseMeet[] = listed.meets.map(({ meet }) => meet);
  const laps = listNearLaps(one, span.weave, from, length);
  const system = span.arrange(listCouplings(one, pairs, listed.meets, laps));
  const { elimination, points } = system;
  const wetted = readWetting(one, from.places, from.rigids, second);
  const known = readJointStep(one, from, swung, stop, locked);

  const places: Float64Array = new Float64Array(from.places.length);
  // The rounds begin where the acceleration of the step before leads, so a smooth movement needs one of them.
  const bow: number = ratio > 0 ? (length * length) / (2 * from.step) : 0;
  for (let k: number = 0; k < places.length; ++k)
    places[k] =
      from.places[k]! + length * from.speeds[k]! + bow * (from.speeds[k]! -
      from.past[k]!);
  const speeds: Float64Array = new Float64Array(places.length);
  readTies(one, end, "left", places, speeds);
  const states: Float64Array = from.rigids.slice();
  const moveScratch: Float64Array = scratch.subarray(offset, offset + 6);
  for (let number: number = 0; number < rigids.length; ++number) {
    if (system.rigids[number] < 0) continue;
    const baseAt: number = STATE * number + 7;
    for (let k: number = 0; k < 6; ++k) {
      const speed: number = states[baseAt + k]!;
      moveScratch[k] =
        length * speed + bow * (speed -
        from.rigidsBefore[baseAt +
        k]!);
    }
    moveRigid(states, number, moveScratch);
  }
  const pulls: Float64Array = from.pulls.slice();
  const kicks: Float64Array = scratch.subarray(offset + 6, offset + 6 + 6 * rigids.length);
  const begins: boolean = second === span.start;
  /** Newton seconds that the points get by themselves. */
  const shoves: Float64Array | null = begins
    ? pushPoints(one, "impulse", from.places, from.rigids, second)
    : null;
  const kicked: boolean = shoves !== null || (begins && span.pushes.length > 0);
  if (kicked)
    for (const { rigid, push } of span.pushes) {
      const own = moveScratch.fill(0);
      push.read(begun[rigid]!, own);
      for (const [k, value] of own.entries()) kicks[6 * rigid + k] += value;
    }
  const held: Map<number, readonly [number, number, number]> = new Map();
  const stuck: Map<string, readonly ILooseSpot[]> = new Map();
  let touches: readonly ILooseTouch[] = [];
  let guided: ReturnType<typeof writeGuides> = {
    depth: 0,
    strikes: false,
    turns: false,
    loads: [],
    marks: new Map(),
  };
  const glued: Parameters<typeof writeLaps>[9] = new Map();
  let lapped: ReturnType<typeof writeLaps> = { touches: [], sunk: new Map() };
  let hits: readonly ILooseHit[] = [];
  let lying: readonly ILooseSpot[] = [];
  let rolls: readonly ILooseRoll[] = [];
  const left: Map<number, number> = new Map();
  let nears: readonly ILooseNear[] = [];
  let holding: readonly ILooseLoad[] = [];
  let pushedRows: readonly number[] = [];
  let turns: Float64Array = from.turns;
  let grips: Float64Array = from.grips;
  let { sides } = from;
  /** Six numbers for each joint. */
  let borne: Float64Array = EMPTY_F64;
  /** Radians by which each piece has turned about itself in this step. */
  const twisted: Float64Array = scratch.subarray(offset + 6 + kicks.length, rootStart);
  let attitudes: Float64Array = from.attitudes;
  let clamped: ReturnType<typeof readClamps> | undefined;
  let depth: number = 0;
  let change: number = Infinity;
  let round: number = 0;
  let share: number = 1;
  const hasRigids: boolean = rigids.length > 0;
  const hasCurls: boolean = one.curls.length > 0;
  const hasJointWork: boolean =
    one.joints.length > 0 ||
    one.drives.length > 0 ||
    one.poses.length > 0 ||
    one.relations.length > 0;
  function follow(): void {
    if (hasRigids) {
      writeRigidSpeeds(states, from, near, far, reach, length, trapezoidal);
      fillRoots(states, stop, roots);
      for (let solid: number = 0; solid < solids.length; ++solid) {
        const { rigid, shift } = solids[solid]!;
        if (rigid >= 0)
          frames[solid]![1] =
            readRigidFrame(one, states, rigid, end, shift, "left", roots[rigid]);
      }
      for (let g: number = 0; g < one.guides.length; ++g) {
        const { rigid, shift } = one.guides[g]!;
        if (rigid >= 0)
          guideFrames[g]![1] = readRigidFrame(
            one,
            states,
            rigid,
            end,
            shift,
            "left",
            roots[rigid],
          );
      }
    }
    if (hasCurls) {
      clamped = readClamps(one, states, end, "left", clamped);
      attitudes = turnPieces(one, base, from.attitudes, places, twisted, clamped);
    }
  }
  follow();
  /**
   * Operations of the next round. The first one has listed the pairs too. The factors are rounded
   * counts of the arithmetic for one of each. They tell when the stated budget is used up and
   * change no answer that is given within it.
   */
  let cost: number = 100 * (span.pairs.length + span.meets.length);
  const guideWork: number =
    one.guides.length > 0
      ? 200 * one.guides.reduce((sum, { cord }) => sum + cords[cord]!.count, 0)
      : 0;
  const each: number = elimination.work +
    100 * strung +
    2000 * (system.activeRigids ?? rigids.length) +
    400 * (pairs.length +
    laps.length) +
    guideWork +
    4000 * meets.length +
    2000 * one.relations.length;
  // Tighten Newton displacement stopping whenever stiff contact, hold, or rigid reactions are present
  // so post-update forces match equilibrium; unconstrained free cord steps use SETTLED.
  const settledShare: number =
    hasRigids || pairs.length > 0 || one.guides.length > 0 || laps.length > 0 || holds.length > 0
      ? SETTLED_FORCE
      : SETTLED;
  const changeLimit: number = settledShare * distance;
  const balance: boolean = rigids.length > 0 && !one.matters.length && !one.joints.length && !holds.length &&
    !one.props.strands?.length && !one.props.laws.length && solids.length > 0;
  let unbalanced: boolean = false;
  let predicted: boolean = false;
  const trials = balance && meets.length ? new Map<ILooseMeet, Set<number>>() : undefined;
  const turnScale: number = distance / angle;
  /** The greatest pull behind a round, and the greatest change that the round gave one. */
  let [strongest, drawn]: [number, number] = [0, 0];
  function pull(slot: number, more: number): void {
    pulls[slot]! += more;
    strongest = Math.max(strongest, Math.abs(pulls[slot]!));
    drawn = Math.max(drawn, Math.abs(more));
  }
  // The loads are read from the pulls before a round, so the first one ends the step only where it leaves them too.
  while (
    (change > changeLimit || unbalanced || predicted ||
    (round === 1 &&
    drawn > settledShare * strongest)) &&
    round < rounds
  ) {
    [strongest, drawn] = [0, 0];
    cost += each;
    if (cost > budget.left) {
      if (budget.left >= 0) budget.left -= cost;
      return null;
    }
    budget.left -= cost;
    cost = 0;
    one.work?.debit("operations");
    ++round;
    one.work?.debit("traversed", system.values.byteLength + system.right.byteLength + system.forces.byteLength);
    system.values.fill(0);
    system.right.fill(0);
    system.forces.fill(0);
    writeWeights(
      one,
      system,
      places,
      states,
      old,
      drive,
      reach,
      end,
      wetted,
      shoves,
      rateReach,
    );
    writePulls(one, system, places, lengths, pulls, late, from.give);
    if (one.bends.length > 0) writeBends(one, system, places);
    const turned: readonly ILooseLoad[] = hasCurls
      ? writeCurls(
          one,
          system,
          places,
          attitudes,
          late,
        )
      : EMPTY_LOADS;
    const shifted: readonly ILooseLoad[] = one.pushes.length > 0
      ? twistCords(
          one,
          system,
          places,
          states,
          end,
          shoves && { second, length: rateReach, places: from.places, rigids: from.rigids },
        )
      : EMPTY_LOADS;
    if (hasRigids)
      writeRigids(
        one,
        system,
        span.outside,
        states,
        from,
        near,
        far,
        reach,
        kicks,
        stop,
        roots,
        rateReach,
      );
    const kept = holds.length > 0
      ? writeHolds(
          one,
          system,
          places,
          states,
          from,
          pulls,
          second,
          end,
        )
      : EMPTY_HELD;
    pushedRows = kept.pushed;
    let joinedDepth: number = 0;
    if (hasJointWork) {
      const joined = writeJoints(
        one,
        system,
        states,
        from,
        turns,
        swung,
        rateReach,
        stop,
        pulls,
        locked,
        sides,
        round > 1,
        known,
      );
      ({ turns, grips, sides, loads: borne } = joined);
      joinedDepth = joined.depth;
    }
    holding =
      kept.loads.length === 0 && turned.length === 0 && shifted.length === 0
        ? EMPTY_LOADS
        : [...kept.loads, ...turned, ...shifted];
    depth = Math.max(kept.depth, joinedDepth);
    const roundPoses: Float64Array | undefined =
      pairs.length + meets.length > 0 && one.links
        ? placeLooseLinks(
            one,
            places,
            states,
            end,
            writeRoots(rigids, states, end, roots),
          )
        : undefined;
    touches = pairs.length > 0
      ? writeTouches(one, system, pairs, places, states, from, frames, readPairs(one, pairs, places, states, end, undefined, roundPoses), length, old, reach, held, left, stop)
      : EMPTY_TOUCHES;
    if (one.guides.length > 0)
      guided = writeGuides(
        one,
        system,
        places,
        states,
        from,
        guideFrames,
        length,
        old,
        reach,
      );
    lapped = laps.length > 0
      ? writeLaps(one, span.weave, system, laps, places, from, length, old, reach, glued)
      : EMPTY_LAPPED;
    if (meets.length > 0) {
      nears = roundPoses ? followMeets(one, searched, meets, roundPoses, from.spots) : EMPTY_NEARS;
      ({ hits, lying, rolls, predicted } = writeMeets(
        one, system, nears, states, from, frames, length, stop, reach, opens, stuck,
        round < rounds ? trials : undefined,
      ));
    } else {
      nears = EMPTY_NEARS;
      hits = EMPTY_HITS;
      lying = EMPTY_SPOTS;
      rolls = EMPTY_ROLLS;
      predicted = false;
    }
    const starts: readonly number[] = elimination.starts;
    const sizes: readonly number[] = elimination.sizes;
    for (let point: number = 0; point < points.length; ++point) {
      const node: number = points[point]!;
      if (node < 0) continue;
      const dst: number = starts[node]!;
      const src: number = 3 * point;
      system.right[dst]! += system.forces[src]!;
      system.right[dst + 1]! += system.forces[src + 1]!;
      system.right[dst + 2]! += system.forces[src + 2]!;
    }
    one.work?.debit("operations", elimination.work);
    if (
      !eliminateBlocks(elimination, system.values, system.right, system.scratch)
    )
      return null;
    if (share < 1)
      for (let k: number = 0; k < system.right.length; ++k)
        system.right[k]! *= share;
    // Elimination can overflow an increment before it is added to a state.
    let next: number = 0;
    for (let point: number = 0; point < points.length; ++point) {
      const node: number = points[point]!;
      if (node < 0) continue;
      const src: number = starts[node]!;
      const dst: number = 3 * point;
      for (let axis: number = 0; axis < 3; ++axis) {
        const more: number = system.right[src + axis]!;
        if (AutoMovieGeometryMath.overflowsBinary64(more)) return null;
        places[dst + axis]! += more;
        const absMore: number = Math.abs(more);
        if (absMore > next) next = absMore;
      }
    }
    for (let number: number = 0; number < system.rigids.length; ++number) {
      if (system.rigids[number] < 0) continue;
      const src: number = starts[system.rigids[number]!]!;
      for (let k: number = 0; k < 6; ++k) {
        const more: number = system.right[src + k]!;
        if (AutoMovieGeometryMath.overflowsBinary64(more)) return null;
        moveScratch[k] = more;
        const scaled: number = Math.abs(more) * (k < 3 ? 1 : turnScale);
        if (scaled > next) next = scaled;
      }
      moveRigid(states, number, moveScratch);
    }
    for (let piece: number = 0; piece < system.twists.length; ++piece) {
      const node: number = system.twists[piece]!;
      if (node < 0) continue;
      const more: number = system.right[starts[node]!]!;
      if (AutoMovieGeometryMath.overflowsBinary64(more)) return null;
      twisted[piece]! += more;
      const scaled: number = Math.abs(more) * turnScale;
      if (scaled > next) next = scaled;
    }
    for (let piece: number = 0; piece < system.pulls.length; ++piece) {
      const node: number = system.pulls[piece]!;
      if (node < 0) continue;
      const more: number = system.right[starts[node]!]!;
      if (AutoMovieGeometryMath.overflowsBinary64(more)) return null;
      pull(piece, more);
    }
    const holdCount: number = system.holds.length;
    for (let hold: number = 0; hold < holdCount; ++hold) {
      const node: number = system.holds[hold]!;
      if (node < 0) continue;
      const src: number = starts[node]!;
      const dst: number = gives.length + HELD * hold;
      const sz: number = sizes[node]!;
      for (let row: number = 0; row < sz; ++row) {
        const more: number = system.right[src + row]!;
        if (AutoMovieGeometryMath.overflowsBinary64(more)) return null;
        pull(dst + row, more);
      }
    }
    for (let joint: number = 0; joint < system.joints.length; ++joint) {
      const node: number = system.joints[joint]!;
      if (node < 0) continue;
      const src: number = starts[node]!;
      const dst: number = gives.length + HELD * (holdCount + joint);
      const sz: number = sizes[node]!;
      for (let row: number = 0; row < sz; ++row) {
        const more: number = system.right[src + row]!;
        if (AutoMovieGeometryMath.overflowsBinary64(more)) return null;
        pull(dst + row, more);
      }
    }
    const relBase: number = gives.length +
      HELD * (holds.length +
      one.joints.length);
    for (
      let relation: number = 0;
      relation < system.relations.length;
      ++relation
    ) {
      const more: number = system.right[starts[system.relations[relation]!]!]!;
      if (AutoMovieGeometryMath.overflowsBinary64(more)) return null;
      pull(relBase + relation, more);
    }
    // Converting a turn to a distance can overflow.
    if (next === Infinity) return null;
    if (next > change && 2 * round > rounds) share /= 2;
    change = next;
    follow();
    unbalanced = balance && !predicted && round < rounds && change <= changeLimit && hits.length > 0 && missesReaction();
  }

  // Hits precede the last correction. Even a small correction on a stiff
  // support can leave an appreciable impulse error. Compare the accepted
  // speed with the one those hits give. Use the same relative stopping
  // tolerance as for the other loads, independent of request duration.
  // tellImpulseDrift still checks the actual history and all event impulses.
  function missesReaction(): boolean {
    const { right, elimination: { starts } } = system;
    const { gravity } = one.props;
    // Elimination has consumed the right hand side for this round.
    one.work?.debit("operations", hits.length);
    right.fill(0);
    for (const { meet: { a, b, rule }, force } of hits) {
      for (let side = 0; side < 2; ++side) {
        if (rule.still === side) continue;
        const body: number = solids[side === 0 ? a : b]!.rigid;
        if (body < 0 || system.rigids[body] < 0) continue;
        const at: number = starts[system.rigids[body]!]!;
        for (let k = 0; k < 3; ++k) right[at + k] += side === 0 ? force[k] : -force[k];
      }
    }
    for (const [body, { mass, shape }] of rigids.entries()) {
      if (system.rigids[body] < 0 || !shape.firm || mass <= 0) continue;
      one.work?.debit("operations");
      const at: number = starts[system.rigids[body]!]!;
      const residual = (axis: number, weight: number): number => {
        const k: number = STATE * body + 7 + axis;
        const first: number = from.rigids[k]!;
        const drive: number = far === 0 ? first : first + far * (from.rigidsBefore[k]! - first);
        return weight + right[at + axis]! / mass - (states[k]! - drive) / rateReach;
      };
      const error = AutoMovieGeometryMath.hypot(residual(0, gravity.x), residual(1, gravity.y), residual(2, gravity.z));
      const scale: number = Math.max(
        AutoMovieGeometryMath.hypot(gravity.x, gravity.y, gravity.z),
        AutoMovieGeometryMath.hypot(right[at]!, right[at + 1]!, right[at + 2]!) / mass,
      );
      if (error > SETTLED_FORCE * scale) return true;
    }
    return false;
  }

  const woven = laps.length > 0 || lapped.touches.length > 0 || lapped.sunk.size > 0
    ? keepLaps(one, laps, lapped, from, places)
    : EMPTY_WOVEN;
  // A firm strand or unilateral hold bound catching its load is an inelastic impact too.
  const jumps: boolean =
    holds.some(
      ({ over, yields }, hold) =>
        over !== undefined &&
        !yields &&
        (pulls[gives.length + HELD * hold] ?? 0) > 0 &&
        (from.pulls[gives.length + HELD * hold] ?? 0) <= 0,
    ) ||
    pushedRows.some((slot) => {
      const pull: number = pulls[slot] ?? 0;
      const prior: number = from.pulls[slot] ?? 0;
      return pull !== 0 && prior === 0;
    }) ||
    woven.strikes ||
    guided.strikes ||
    touches.some(({ strikes }) => strikes);
  if (jumps && ratio > 0)
    return stepLoose(one, span, { ...from, step: 0 }, second, end, opens, budget, rounds, false, least);

  const led: readonly boolean[] = points.map((node) => node < 0);
  for (const [point, free] of led.entries())
    if (!free)
      for (let k: number = 3 *
      point; k < 3 * point + 3; ++k)
      speeds[k] = (places[k] -
      old[k]) / reach;
  for (const { declared: { damping }, strands } of cords)
    for (const strand of strands)
      dampPoints(damping ?? 0, strand, masses, led, places, speeds, length);

  // A pair that was left out was farther than `near` at the begin. The way of both sides has to stay below that.
  const hasLeft: boolean = pairs.length < span.pairs.length || meets.length < span.meets.length;
  const surfaces = listed.meets.some(({ meet }) => meet.rule.kind !== "passes")
    ? new Float64Array(one.rigids.length + one.movers.length) : undefined;
  const nearing: number = hasLeft || surfaces
    ? prepareNearing(one, from, second, end, { first: 0, last: strung, rigids: true }, surfaces)({ places, speeds, rigids: states })
    : 0;
  /** How many times as far as it was looked something went that may have met what was left out. */
  let unseen: number = 0;
  if (hasLeft && reachesOthers(one, span, from, frames.map(([begin]) => begin), second, length, listed, nearing)) {
    if (least === 0)
      return stepLoose(one, span, from, second, end, opens, budget, rounds, trapezoidal, upperSum(2 * nearing, distance));
    unseen = nearing / listed.near;
  }

  /** Metres by which a pair overlaps beyond what its materials tell. Of a layer only the firm part behind it is given. */
  function sinks({ kind, give, layers }: ILooseRule, own: number): number {
    return kind !== "passes" && (layers.length > 0 || give === null) ? own : 0;
  }
  const marks: Map<number, ILooseMark> = new Map();
  for (const [slot, own] of left)
    if (own > 0) marks.set(slot, { mark: 0, anchor: [0, 0, 0], sunk: own });
  const waiting = pairs.length > 0 && from.marks.size > 0
    ? pairs.filter(({ slot }) => from.marks.get(slot)?.mark === 2)
    : [];
  if (waiting.length > 0) {
    for (
      const [index, { distance: gap }] of
      readPairs(one, waiting, places, states, end).entries()
    )
      if (gap <= 0)
        marks.set(waiting[index]!.slot, { mark: 2, anchor: [0, 0, 0], sunk: 0 });
  }
  for (const { pair, depth: own, anchor, slides } of touches) {
    marks.set(pair.slot, {
      mark: pair.rule.kind === "sticks" ? 3 : slides ? 5 : 1,
      anchor,
      sunk: left.get(pair.slot) ?? 0,
    });
    depth = Math.max(depth, sinks(pair.rule, own));
  }
  for (const { meet: { rule }, depth: own } of hits)
    depth =
    Math.max(depth, sinks(rule, own));
  depth = Math.max(depth, woven.depth, guided.depth);

  /** Share of a load in this step that acts at least, since a push of one second lasts no longer than what counts as nothing. */
  const lasting: number = kicked ? length / one.time : 1;
  let loaded: number = 0;
  const parted: readonly number[] = holds.flatMap((
    { breaks, directions, turns: whole, rows },
    hold,
  ) => {
    if (system.holds[hold] < 0 || breaks === null) return [];
    const [ways, first]: [number, number] = [directions.length / 3, directions.length / 3 + (whole ? 3 : 0)];
    // Its directions are square to each other, so the sum of the squares is that of the force.
    let [force, moment]: [number, number] = [0, 0];
    for (let row: number = 0; row < first + rows.length; ++row) {
      const square: number = squared(lasting * pulls[gives.length + HELD * hold + row]);
      if (row < ways || (row >= first && rows[row - first].axis < 3))
        force += square;
      else moment += square;
    }
    [force, moment] = [Math.sqrt(force), Math.sqrt(moment)];
    weigh(breaks, force, moment);
    return isBorne(breaks, [force, 0, 0], [moment, 0, 0]) ? [] : [hold];
  });
  // What brings a joint together behind a jump of the speeds is no lasting load.
  const dropped: readonly number[] = from.jumped
    ? []
    : one.joints.flatMap(({ breaks, off }, joint) => {
        if (off || breaks === null) return [];
        const load: Float64Array = borne.slice(HELD * joint, HELD * (joint + 1)).map(
          (value) => lasting * value,
        );
        weigh(breaks, sizeOfThree(load, 0), sizeOfThree(load, 3));
        return isBorne(breaks, load, load.subarray(3)) ? [] : [joint];
      });
  /** Keep the greatest load over what is borne. */
  function weigh(breaks: ILooseBreaks, force: number, moment: number): void {
    if (force > 0) loaded = Math.max(loaded, force / breaks.force);
    if (moment > 0) loaded = Math.max(loaded, moment / breaks.moment);
  }
  function sizeOfThree(values: Float64Array, at: number): number {
    return Math.sqrt(squared(values[at]!) + squared(values[at + 1]!) + squared(values[at + 2]!));
  }
  const snapped: { readonly statement: number; readonly rigid: number }[] = [];
  /** Limits of which nothing tells whether they were passed before the end. */
  const unread: ILooseOpenLimit[] = [];
  for (const [rigid, outside] of span.outside.entries()) {
    let before: Float64Array | null = null;
    for (const limit of outside?.limits ?? []) {
      const { type, statement, over, bound } = limit;
      if (
        type !== "parts" ||
        from.gone.includes(statement) ||
        snapped.some((
        one,
      ) => one.statement === statement)
      )
        continue;
      const last: number = over(stop, roots[rigid]!);
      if (last > 0) {
        snapped.push({ statement, rigid });
        continue;
      }
      if (!bound) {
        // Nothing tells what it does before the end, unless it does not act.
        if (last > -Infinity) unread.push({ type, statement, second });
        continue;
      }
      before ??= readStepBegin(from.rigids, states, rigid, isEven);
      const { second: found, open }: IPassing = findStepPassing(
        rigids[rigid]!.shape,
        limit,
        before,
        states.subarray(STATE * rigid, STATE * (rigid + 1)),
        second,
        end,
      );
      if (found !== null) snapped.push({ statement, rigid });
      if (open !== null) unread.push({ type, statement, second: open });
    }
  }
  const sums: Map<number, [number, number, number]> = new Map();
  function gather(key: number, force: readonly [number, number, number]): void {
    const sum: [number, number, number] = sums.get(key) ?? [0, 0, 0];
    sums.set(key, [sum[0] + force[0], sum[1] + force[1], sum[2] + force[2]]);
  }
  function sizeOf(key: number): number {
    const [x, y, z]: [number, number, number] = sums.get(key) ?? [0, 0, 0];
    return Math.sqrt(x * x + y * y + z * z);
  }
  // What stops a point in the step that catches it, and in the next one, is no lasting pull.
  for (const { pair: { cord, solid, rule, slot }, load: { force } } of touches)
    if (
    rule.kind === "sticks" &&
    rule.breaks !== null &&
    from.marks.get(slot)?.mark === 3 &&
    !from.jumped
  )
    gather(cord * solids.length + solid, force);
  const loosened = [...sums.keys()].flatMap((key) => {
    const [cord, solid]: [number, number] = [
      Math.floor(key / solids.length),
      key % solids.length,
    ];
    const { pair: { rule }, load: { point } } = touches.find(({ pair }) => pair.cord === cord && pair.solid === solid)!;
    return sizeOf(key) > rule.breaks!
      ? [{ cord, solid, statement: rule.statement, place: point }]
      : [];
  });
  for (const { pair } of touches)
    if (
    loosened.some(({ cord, solid }) => cord === pair.cord && solid === pair.solid)
  )
    marks.set(pair.slot, { mark: 2, anchor: [0, 0, 0], sunk: 0 });

  sums.clear();
  for (const { meet: { a, b, rule }, force } of hits)
    if (
    rule.kind === "sticks" &&
    rule.breaks !== null
  )
    gather(a * solids.length + b, force);
  const freed: readonly ILooseMeet[] = meets.filter(
    ({ a, b, rule }) => rule.kind === "sticks" && rule.breaks !== null && sizeOf(a * solids.length + b) > rule.breaks,
  );
  const spots: readonly ILooseSpot[] = [
    ...hits.filter(({ meet }) => !freed.includes(meet)).map(({ spot }) => spot),
    ...lying,
    ...rolls.map(({ spot }) => spot),
    ...nears.flatMap(({ side }) => (side ? [side] : [])),
  ];
  const loosed: ReadonlySet<number> = new Set([
    ...nears.filter(({ meet: { a, b }, gap }) => gap <= 0 && from.loosed.has(a * solids.length + b)).map((
      { meet: { a, b } },
    ) => a * solids.length + b),
    ...freed.map(({ a, b }) => a * solids.length + b),
  ]);
  /** Whether the friction of a touch jumps behind this step. The force there is another one, and the parts that touch are the same. */
  const turned: boolean = woven.turns ||
    guided.turns ||
    [touches, hits, rolls].some((
    all: readonly { readonly turns: boolean }[],
  ) => all.some((
    { turns: other },
  ) => other));
  const jumped: boolean = jumps || kicked;
  const ties: readonly ILooseTies[] = followTies(one, from.ties, turns, stop);
  /** Whether a tie took hold or let go, so that the speeds jump behind this step. */
  const tied: boolean = ties.some(({ states: now }, pose) =>
    now.some(
      ({ engaged }, tie) => engaged !== from.ties[pose].states[tie].engaged,
    ),
  );
  // A point that is caught gets the speed of what holds it at once, and nothing before that counts.
  const caught: boolean = jumped ||
    woven.caught ||
    turned ||
    tied ||
    from.jumped ||
    [...marks].some(([slot, { mark }]) => mark === 3 && from.marks.get(slot)?.mark !== 3);

  const loads: readonly ILooseLoad[] = [
    ...holding, ...touches.map(({ load }) => load),
    ...guided.loads,
    ...hits.flatMap(({ meet, force, place: point }) => shareLoad(one, meet, { force, point })),
    ...rolls.flatMap(({ meet, moment, place: point }) => shareLoad(one, meet, { force: [0, 0, 0], moment, point })),
    ...one.ties.filter(({ point }) => point < strung).map((
      { point, mover },
    ): ILooseLoad => ({
      statement: -1, mover, rigid: -1,
      force: [system.forces[3 * point], system.forces[3 * point + 1], system.forces[3 * point + 2]],
      point: [places[3 * point], places[3 * point + 1], places[3 * point + 2]],
    })),
  ];
  const hasYielding: boolean = cords.some(({ cord }) => cord.yields !== undefined);
  let yielded: Float64Array = lengths;
  if (hasYielding) {
    yielded = lengths.slice();
    for (const { start, pieces: own, cord } of cords) {
      if (cord.yields === undefined) continue;
      const factor: number = 1 + cord.yields;
      for (let piece: number = start; piece < start + own; ++piece) {
        const a: number = 3 * pieces[2 * piece]!;
        const b: number = 3 * pieces[2 * piece + 1]!;
        const dx: number = places[b]! - places[a]!;
        const dy: number = places[b + 1]! - places[a + 1]!;
        const dz: number = places[b + 2]! - places[a + 2]!;
        const pieceLen: number = Math.sqrt(dx * dx + dy * dy + dz * dz);
        yielded[piece] *= Math.max(1, pieceLen / lengths[piece]! / factor);
      }
    }
  }
  const gone: Uint8Array = from.parted.slice();
  for (const hold of parted) gone[hold] = 1;
  const rigidCrossing = surfaces
    ? findRigidCrossing(one, listed.meets, hits, from.rigids, states, second, end, surfaces, budget)
    : null;
  const lapCrossing: { readonly share: number; readonly near: number } | null =
    findLapCrossing(one, span.weave, laps, from.places, places, {
      initial: from.speeds, final: speeds, start: second, end,
    });
  return {
    second: end,
    length,
    ...(isEven ? { isEven } : {}),
    ...(balance
      ? { balance: { far, reach, rate: rateReach } } : {}),
    touches,
    laps: lapped.touches,
    unlapped: woven.unlapped,
    hits,
    strikes: [],
    loads,
    pushes: [],
    left: change,
    missed: 0,
    depth,
    parted,
    dropped,
    loaded,
    snapped,
    ...(unread.length > 0 ? { opens: unread } : {}),
    loosened,
    freed,
    near: listed.near,
    ...(span.meshes && listed.pairs.length ? { pairGaps: listed.pairs } : {}),
    ...(span.meshes && surfaces ? { meetGaps: listed.meets } : {}),
    ...(rigidCrossing ? { rigidCrossing } : {}),
    lapCrossing,
    way: Math.max(
      rigidCrossing?.way ?? 0,
      measureWay(one, listed, from, { places, speeds, rigids: states }, frames, second, end, hasLeft || surfaces ? nearing : undefined, touches),
      lapCrossing !== null ? 2 : 0,
      unseen,
    ),
    state: {
      ...from,
      places,
      speeds,
      lengths: yielded,
      attitudes,
      attitudesBefore: from.attitudes,
      pulls,
      marks,
      guideMarks: guided.marks,
      laps: woven.laps,
      jumped,
      step: caught ? 0 : length,
      parted: gone,
      gone: [...from.gone, ...snapped.map(({ statement }) => statement)],
      before: from.places,
      past: from.speeds,
      rigids: states,
      rigidsBefore: from.rigids,
      turns,
      turnsBefore: from.turns,
      grips,
      ties,
      sides,
      spots,
      loosed,
      momenta: readMomenta(rigids, states, stop),
      momentaBefore: from.momenta,
    },
  };
}

/** Greatest ratio of a step to the one before. The method stays stable up to 2.41. */
const RATIO: number = 2;
