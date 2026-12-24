import { AutoMovieGeometryMath as Math3 } from "@automovie/geometry";

import { STATE } from "../free-flight/STATE";
import { writeRoot } from "../free-flight/writeRoot";
import { HELD } from "./HELD";
import type { ILooseCase } from "./ILooseCase";
import type { ILooseHit } from "./ILooseHit";
import type { ILooseLoad } from "./ILooseLoad";
import type { ILooseMeet } from "./ILooseMeet";
import type { ILooseNear } from "./ILooseNear";
import type { ILooseRoll } from "./ILooseRoll";
import type { ILooseRule } from "./ILooseRule";
import type { ILooseSpan } from "./ILooseSpan";
import type { ILooseSpot } from "./ILooseSpot";
import type { ILooseState } from "./ILooseState";
import type { ILooseStep } from "./ILooseStep";
import type { ILooseTouch } from "./ILooseTouch";
import { ROUNDS } from "./ROUNDS";
import { SETTLED } from "./SETTLED";
import { dampPoints } from "./dampPoints";
import { eliminateBlocks } from "./eliminateBlocks";
import { isBorne } from "./isBorne";
import { isPoint } from "./isPoint";
import { keepLaps } from "./keepLaps";
import { listCouplings } from "./listCouplings";
import { listLatched } from "./listLatched";
import { listNearLaps } from "./listNearLaps";
import { listNearPairs } from "./listNearPairs";
import { measureLaps } from "./measureLaps";
import { measurePieces } from "./measurePieces";
import { measureStep } from "./measureStep";
import { measureWay } from "./measureWay";
import { moveRigid } from "./moveRigid";
import { readClamps } from "./readClamps";
import { readLate } from "./readLate";
import { readMeets } from "./readMeets";
import { readMomenta } from "./readMomenta";
import { readMover } from "./readMover";
import { readPairs } from "./readPairs";
import { readRigidFrame } from "./readRigidFrame";
import { readTies } from "./readTies";
import { readWetting } from "./readWetting";
import { shareLoad } from "./shareLoad";
import { turnPieces } from "./turnPieces";
import { writeBends } from "./writeBends";
import { writeCurls } from "./writeCurls";
import { writeHolds } from "./writeHolds";
import { writeJoints } from "./writeJoints";
import { writeLaps } from "./writeLaps";
import { writeMeets } from "./writeMeets";
import { writePulls } from "./writePulls";
import { writeRigidSpeeds } from "./writeRigidSpeeds";
import { writeRigids } from "./writeRigids";
import { writeTouches } from "./writeTouches";
import { writeWeights } from "./writeWeights";

/**
 * Make one step of all cords and rigid bodies: places, attitudes, pulls and touches at its end
 * in one system. Sheets and volumes only go on with their speeds here, and {@link sweepMeshes} moves them behind it.
 *
 * Everything that leads is read at the end of the step, so nothing is predicted. The step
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
 * Each round costs what the order of elimination and the pairs tell before it is made. One that
 * costs more than what is left is not begun.
 *
 * @param opens Whether solids that would strike each other push nothing yet, which finds the
 *   state in which they meet.
 * @param budget Operations that are left. They are counted down, also by rounds that do not settle.
 *   Below 0 they are used up, and the number is what the next round lacks.
 * @param lasts Rounds after which the places count as they are, or `null` to go on until they settle.
 *   With such an end each round whose change grows halves the changes behind it, so that rounds that
 *   swing about an answer draw nearer to it.
 * @returns The step, or the greatest change that was left in metres when it did not settle.
 * @reference Hairer, Nørsett and Wanner, Solving Ordinary Differential Equations I, 2nd
 *   edition, III.5: the backward formula of second order for unequal steps, and its error.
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
  lasts: number | null = null,
): ILooseStep | number {
  const { cords, masses, strung, pieces, movers, carriers, solids, rigids, holds, gives, distance, angle } = one;
  const length: number = end - second;
  const latched: ReadonlySet<number> = listLatched(one, from.turns, second);
  const earlier: ReadonlySet<number> = listLatched(
    one,
    from.turnsBefore,
    second - from.step,
  );
  /** Whether a joint is latched or freed here, so that its speed jumps. */
  const switched: boolean = from.step > 0 &&
    (earlier.size !== latched.size ||
    [...latched].some((
    coordinate,
  ) => !earlier.has(coordinate)));
  const ratio: number = from.step > 0 && !switched && length <= RATIO * from.step * (1 + SETTLED)
    ? length / from.step
    : 0;
  const whole: number = 1 + 2 * ratio;
  const [near, far]: [number, number] = [
    ((1 + ratio) * (1 + ratio)) / whole,
    (-ratio * ratio) / whole,
  ];
  const reach: number = (length * (1 + ratio)) / whole;
  function look(now: Float64Array, before: Float64Array): Float64Array {
    return now.map((value, k) => near * value + far * before[k]);
  }
  const old: Float64Array = look(from.places, from.before);
  const drive: Float64Array = look(from.speeds, from.past);
  const swung: Float64Array = look(from.turns, from.turnsBefore);
  const lengths: Float64Array = span.shape
    ? span.shape(second, end, from.lengths)
    : from.lengths;
  const base: Float64Array = span.base(end);
  const late = readLate(one, from, near, far, reach);
  // A force that jumps at the end belongs to the next step.
  const stop: number = Math3.adjacentFloat64(end, false);

  const frames: [Float64Array, Float64Array][] = solids.map((
    { rigid, shift },
    solid,
  ) => {
    if (rigid < 0)
      return [readMover(movers[carriers[solid]], null, second, "right"), readMover(movers[carriers[solid]], null, end, "left")];
    const begin: Float64Array = readRigidFrame(one, from.rigids, rigid, second, shift);
    return [begin, begin];
  });
  const listed = listNearPairs(
    one,
    span,
    from,
    frames.map(([begin]) => begin),
    second,
    length,
  );
  const pairs = listed.pairs.map(({ pair }) => pair);
  const meets: readonly ILooseMeet[] = listed.meets.map(({ meet }) => meet);
  const laps = listNearLaps(one, span.weave, from, length);
  const system = span.arrange(listCouplings(one, pairs, listed.meets, laps));
  const { elimination, points } = system;
  const wetted = readWetting(one, from.places, second);

  const places: Float64Array = from.places.map(
    (value, k) => value + length * from.speeds[k],
  );
  const speeds: Float64Array = new Float64Array(places.length);
  readTies(one, end, "left", places, speeds);
  const states: Float64Array = from.rigids.slice();
  for (const number of rigids.keys())
    moveRigid(states, number, states.slice(STATE * number + 7, STATE * (number + 1)).map((
    value,
  ) => length * value));
  const pulls: Float64Array = from.pulls.slice();
  const kicks: Float64Array = new Float64Array(6 * rigids.length);
  const kicked: boolean = second === span.start && span.pushes.length > 0;
  if (kicked)
    for (const { rigid, push } of span.pushes) {
      const own: Float64Array = new Float64Array(6);
      push.read(
        writeRoot(
          rigids[rigid].shape,
          second,
          from.rigids.subarray(STATE * rigid, STATE * (rigid + 1)),
          1,
        ),
        own,
      );
      for (const [k, value] of own.entries()) kicks[6 * rigid + k] += value;
    }
  const held: Map<number, [number, number, number]> = new Map();
  const stuck: Map<string, readonly ILooseSpot[]> = new Map();
  let touches: readonly ILooseTouch[] = [];
  const glued: Parameters<typeof writeLaps>[9] = new Map();
  let lapped: ReturnType<typeof writeLaps> = { touches: [], sunk: new Map() };
  let hits: readonly ILooseHit[] = [];
  let lying: readonly ILooseSpot[] = [];
  let rolls: readonly ILooseRoll[] = [];
  const left: Map<number, number> = new Map();
  let nears: readonly ILooseNear[] = [];
  let holding: readonly ILooseLoad[] = [];
  let turns: Float64Array = from.turns;
  let grips: Float64Array = from.grips;
  let { sides } = from;
  /** Six numbers for each joint. */
  let borne: Float64Array = new Float64Array(0);
  /** Radians by which each piece has turned about itself in this step. */
  const twisted: Float64Array = new Float64Array(gives.length);
  let attitudes: Float64Array = from.attitudes;
  let depth: number = 0;
  let change: number = Infinity;
  let grown: number = 0;
  let round: number = 0;
  let share: number = 1;
  function follow(): void {
    writeRigidSpeeds(states, from, near, far, reach);
    for (const [solid, { rigid, shift }] of solids.entries())
      if (rigid >= 0)
      frames[solid] =
        [frames[solid][0], readRigidFrame(one, states, rigid, stop, shift)];
    attitudes =
      turnPieces(one, base, from.attitudes, places, twisted, readClamps(one, states, end, "left"));
  }
  follow();
  /** Operations of the next round. The first one has listed the pairs too. */
  let cost: number = 100 * (span.pairs.length + span.meets.length);
  const each: number = elimination.work +
    100 * strung +
    2000 * rigids.length +
    400 * (pairs.length +
    laps.length) +
    4000 * meets.length +
    2000 * one.relations.length;
  while (change > SETTLED * distance) {
    if (round === lasts) break;
    if (lasts === null && (round === ROUNDS || grown === 3)) return change;
    cost += each;
    if (cost > budget.left) {
      if (budget.left >= 0) budget.left -= cost;
      return change;
    }
    budget.left -= cost;
    cost = 0;
    ++round;
    system.values.fill(0);
    system.right.fill(0);
    system.forces.fill(0);
    writeWeights(one, system, places, old, drive, reach, end, wetted);
    writePulls(one, system, places, lengths, pulls, late);
    writeBends(one, system, places);
    const turned: readonly ILooseLoad[] = writeCurls(
      one,
      system,
      places,
      attitudes,
      late,
    );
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
    );
    const kept = writeHolds(one, system, places, states, from, pulls, end);
    const joined = writeJoints(
      one,
      system,
      states,
      from,
      turns,
      swung,
      reach,
      stop,
      pulls,
      latched,
      sides,
      round > 1,
    );
    ({ turns, grips, sides, loads: borne } = joined);
    holding = [...kept.loads, ...turned];
    depth = Math.max(kept.depth, joined.depth);
    touches =
      writeTouches(one, system, pairs, places, states, from, frames, readPairs(one, pairs, places, states, end), length, old, reach, held, left, stop);
    lapped =
      writeLaps(one, span.weave, system, laps, places, from, length, old, reach, glued);
    nears = readMeets(one, meets, places, states, end, from.spots);
    ({ hits, lying, rolls } = writeMeets(one, system, nears, states, from, frames, length, stop, reach, opens, stuck));
    for (const [point, node] of points.entries())
      if (node >= 0)
        for (let axis: number = 0; axis < 3; ++axis)
        system.right[elimination.starts[node] +
        axis] += system.forces[3 * point +
        axis];
    if (!eliminateBlocks(elimination, system.values, system.right))
      return change;
    if (share < 1)
      for (let k: number = 0; k < system.right.length; ++k)
      system.right[k] *= share;
    let next: number = 0;
    for (const [point, node] of points.entries()) {
      if (node < 0) continue;
      for (let axis: number = 0; axis < 3; ++axis) {
        const more: number = system.right[elimination.starts[node] + axis];
        places[3 * point + axis] += more;
        next = Math.max(next, Math.abs(more));
      }
    }
    for (const [number, node] of system.rigids.entries()) {
      const move: Float64Array = system.right.slice(
        elimination.starts[node],
        elimination.starts[node] + 6,
      );
      moveRigid(states, number, move);
      // A turn counts as a way by what of both is nothing.
      for (const [k, more] of move.entries())
        next =
        Math.max(next, Math.abs(more) * (k < 3 ? 1 : distance / angle));
    }
    for (const [piece, node] of system.twists.entries()) {
      if (node < 0) continue;
      const more: number = system.right[elimination.starts[node]];
      twisted[piece] += more;
      next = Math.max(next, (Math.abs(more) * distance) / angle);
    }
    for (const [piece, node] of system.pulls.entries())
      if (node >= 0) pulls[piece] += system.right[elimination.starts[node]];
    for (const [hold, node] of [...system.holds, ...system.joints].entries())
      if (node >= 0)
        for (let row: number = 0; row < elimination.sizes[node]; ++row)
          pulls[gives.length +
          HELD * hold +
          row] += system.right[elimination.starts[node] +
          row];
    for (const [relation, node] of system.relations.entries())
      pulls[gives.length +
      HELD * (holds.length +
      one.joints.length) +
      relation] +=
      system.right[elimination.starts[node]];
    // A number that is none is no smaller than anything and ends the rounds here.
    if (!(next < Infinity)) return change;
    grown = next > change ? grown + 1 : 0;
    if (lasts !== null && next > change) share /= 2;
    change = next;
    follow();
  }

  const woven = keepLaps(one, laps, lapped, from, places);
  const jumps: boolean = woven.strikes ||
    touches.some(({ strikes }) => strikes);
  if (jumps && ratio > 0)
    return stepLoose(one, span, { ...from, step: 0 }, second, end, opens, budget, lasts);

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

  /** Metres by which a pair overlaps beyond what its materials tell. Of a layer only the firm part behind it is given. */
  function sinks({ kind, give, layers }: ILooseRule, own: number): number {
    return kind !== "passes" && (layers.length > 0 || give === null) ? own : 0;
  }
  const marks: Uint8Array = new Uint8Array(from.marks.length);
  const anchors: Float64Array = new Float64Array(from.anchors.length);
  const sunk: Float64Array = new Float64Array(from.sunk.length);
  for (const [slot, own] of left) sunk[slot] = own;
  const last = readPairs(
    one,
    pairs.filter(({ slot }) => from.marks[slot] === 2),
    places,
    states,
    end,
  );
  let waiting: number = 0;
  for (const { slot } of pairs)
    if (
    from.marks[slot] === 2 &&
    last[waiting++].distance <= 0
  )
    marks[slot] = 2;
  for (const { pair, depth: own, anchor, slides } of touches) {
    marks[pair.slot] = pair.rule.kind === "sticks" ? 3 : slides ? 5 : 1;
    anchors.set(anchor, 3 * pair.slot);
    depth = Math.max(depth, sinks(pair.rule, own));
  }
  for (const { meet: { rule }, depth: own } of hits)
    depth =
    Math.max(depth, sinks(rule, own));
  depth = Math.max(depth, woven.depth);

  /** Share of a load in this step that acts at least, since a push of one second lasts no longer than what counts as nothing. */
  const lasting: number = kicked ? length / one.time : 1;
  const parted: readonly number[] = holds.flatMap((
    { breaks, directions, turns: whole, rows },
    hold,
  ) => {
    if (system.holds[hold] < 0 || breaks === null) return [];
    const [ways, first]: [number, number] = [directions.length / 3, directions.length / 3 + (whole ? 3 : 0)];
    // Its directions are square to each other, so the sum of the squares is that of the force.
    let [force, moment]: [number, number] = [0, 0];
    for (let row: number = 0; row < first + rows.length; ++row) {
      const square: number = (lasting * pulls[gives.length + HELD * hold + row]) ** 2;
      if (row < ways || (row >= first && rows[row - first].axis < 3))
        force += square;
      else moment += square;
    }
    return isBorne(breaks, [Math.sqrt(force), 0, 0], [Math.sqrt(moment), 0, 0])
      ? []
      : [hold];
  });
  // What brings a joint together behind a jump of the speeds is no lasting load.
  const dropped: readonly number[] = from.calm < 0
    ? []
    : one.joints.flatMap(({ breaks, off }, joint) => {
        const load: Float64Array = borne.slice(HELD * joint, HELD * (joint + 1)).map((value) => lasting * value);
        return off || isBorne(breaks, load, load.subarray(3)) ? [] : [joint];
      });
  const snapped: { readonly statement: number; readonly rigid: number }[] = [];
  for (const [rigid, outside] of span.outside.entries())
    for (const { type, statement, over } of outside?.limits ?? []) {
      if (
        type !== "parts" ||
        from.gone.includes(statement) ||
        snapped.some((
        one,
      ) => one.statement === statement)
      )
        continue;
      if (
        over(stop, writeRoot(rigids[rigid].shape, stop, states.subarray(STATE * rigid, STATE * (rigid + 1)), 1)) >
        0
      )
        snapped.push({ statement, rigid });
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
    from.marks[slot] === 3 &&
    from.calm >= 0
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
    marks[pair.slot] = 2;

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
  function pairsOf(all: readonly ILooseSpot[]): string {
    return [...new Set(all.filter((spot) => spot.kind !== "lies" && isPoint(spot)).map((
      { a, b },
    ) => a * solids.length + b))].sort((
      a,
      b,
    ) => a - b).join();
  }

  /** Whether a mark is that of a cord. Those of sheets and volumes are written behind this step. */
  function isStrung(slot: number): boolean {
    const item: number = Math.floor(slot / solids.length);
    return item < strung || item >= masses.length;
  }
  const changed: boolean = switched || woven.changed || parted.length > 0 || dropped.length > 0 || snapped.length > 0 || loosened.length > 0 || freed.length > 0 || pairsOf(spots) !== pairsOf(from.spots)
    || marks.some((mark, slot) => (mark % 2 > 0) !== (from.marks[slot] % 2 > 0) && isStrung(slot));
  /** Whether the friction of a touch jumps behind this step. The force there is another one, and the parts that touch are the same. */
  const turned: boolean = woven.turns ||
    [touches, hits, rolls].some((
    all: readonly { readonly turns: boolean }[],
  ) => all.some((
    { turns: other },
  ) => other));
  // A step that looks back over one place has no jump behind it, only a lower order.
  const calm: number = jumps || kicked
    ? -1
    : changed || turned || from.calm < 0
      ? 0
      : ratio === 0
        ? CALM - 2
        : Math.min(CALM, from.calm + 1);
  // A point that is caught gets the speed of what holds it at once, and nothing before that counts.
  const caught: boolean = jumps ||
    woven.caught ||
    kicked ||
    turned ||
    from.calm < 0 ||
    marks.some((
    mark,
    slot,
  ) => mark === 3 && from.marks[slot] !== 3);
  const rates: Float64Array = speeds.map(
    (value, k) => (value - from.speeds[k]) / length,
  );
  const gains: Float64Array = Float64Array.from(
    { length: 6 * rigids.length },
    (_, k) => {
      const at: number = STATE * Math.floor(k / 6) + 7 + (k % 6);
      return (states[at] - from.rigids[at]) / length;
    },
  );
  let error: number | null = null;
  if (calm === CALM) {
    error =
      measureStep(rates.subarray(0, 3 * strung), from.rates.subarray(0, 3 * strung), length, from.step, 1);
    for (const number of rigids.keys())
      for (
        const [at, size] of
        [[6 * number, 1], [6 * number + 3, distance / angle]]
      )
        error =
          Math.max(error, measureStep(gains.subarray(at, at + 3), from.gains.subarray(at, at + 3), length, from.step, size));
  }

  const loads: readonly ILooseLoad[] = [
    ...holding, ...touches.map(({ load }) => load),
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
  const yielded: Float64Array = lengths.slice();
  const long: Float64Array = measurePieces(pieces, places);
  for (const { start, pieces: own, cord } of cords) {
    if (cord.yields === undefined) continue;
    for (let piece: number = start; piece < start + own; ++piece)
      yielded[piece] *=
        Math.max(1, long[piece] / lengths[piece] / (1 + cord.yields));
  }
  const gone: Uint8Array = from.parted.slice();
  for (const hold of parted) gone[hold] = 1;
  return {
    second: end,
    length,
    touches,
    laps: lapped.touches,
    unlapped: woven.unlapped,
    hits,
    strikes: [],
    loads,
    pushes: [],
    changed,
    error,
    depth,
    parted,
    dropped,
    snapped,
    loosened,
    freed,
    way: Math.max(
      measureWay(one, listed, from, { places, rigids: states }, frames),
      measureLaps(one, span.weave, laps, from.places, places),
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
      anchors,
      sunk,
      laps: woven.laps,
      rates,
      calm,
      step: caught ? 0 : length,
      parted: gone,
      gone: [...from.gone, ...snapped.map(({ statement }) => statement)],
      before: from.places,
      past: from.speeds,
      rigids: states,
      rigidsBefore: from.rigids,
      gains,
      turns,
      turnsBefore: from.turns,
      grips,
      sides,
      spots,
      loosed,
      momenta: readMomenta(rigids, states, stop),
      momentaBefore: from.momenta,
    },
  };
}

/**
 * Greatest ratio of a step to the one before. The method stays stable up to 2.41, and steps
 * here differ by halving.
 */
const RATIO: number = 2;

/**
 * Steps after a jump of the speeds from which on their changes tell an error. The formula
 * looks back over two places, a speed so belongs to three of them, and the error is read from
 * three speeds. With fewer steps behind the jump it would measure the jump.
 */
const CALM: number = 5;
