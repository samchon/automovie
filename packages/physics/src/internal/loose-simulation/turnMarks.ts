import type { AutoMoviePhysicsClearanceReading } from "../../services/AutoMoviePhysicsClearanceReading";
import { turnInto } from "../influence/turnInto";
import type { ILooseCase } from "./ILooseCase";
import type { ILooseEnd } from "./ILooseEnd";
import type { ILooseRule } from "./ILooseRule";
import type { ILooseSpan } from "./ILooseSpan";
import type { ILooseSpot } from "./ILooseSpot";
import type { ILooseState } from "./ILooseState";
import { isPoint } from "./isPoint";
import { multiplyTurns } from "./multiplyTurns";
import { namePart } from "./namePart";
import { readEnd } from "./readEnd";
import { readFrameTurn } from "./readFrameTurn";
import { readMeets } from "./readMeets";
import { readMover } from "./readMover";
import { readPairs } from "./readPairs";
import { readRigidFrame } from "./readRigidFrame";

/** What becomes of a pair that lies in each other too deep at the begin. */
type ILies = "keeps" | "passes" | "sticks";

/** How a finding says it. */
const SAID: Readonly<Record<ILies, string>> = {
  keeps: "They begin so. This overlap pushes nothing, and only what goes deeper is pushed back",
  passes: "They begin so, and pass each other until they were once apart",
  sticks: "They begin so, and stick to each other where they are",
};

/**
 * Bring what is kept of touches and holds in line with what holds from a known second on.
 *
 * What holds a thing lies in touch with it, so both do not push each other until they were
 * once apart. The same goes for a pair that passed until now and overlaps.
 *
 * @param begins Whether the request begins here without a state before. An overlap then stays and
 *   pushes nothing, because a push would throw both apart, and one of more than the tolerance is
 *   told. In a measured layer the overlap is what bears the load, so it pushes from the begin,
 *   down to the depth that no force passes.
 */
export function turnMarks(
  one: ILooseCase,
  { pairs, meets, system }: ILooseSpan,
  state: ILooseState,
  second: number,
  begins: boolean,
): Pick<ILooseState, "marks" | "anchors" | "spots" | "loosed" | "bonds" | "sunk"> {
  const { ties, holds, cords, distance, solids, carriers, movers, report } = one;
  /** The deepest overlap that is told of each two parts. */
  const deep: Map<string, { readonly depth: number; readonly lies: ILies }> = new Map();
  function overlap(depth: number, lies: ILies, names: string): void {
    if (!(depth <= (deep.get(names)?.depth ?? 0))) deep.set(names, { depth, lies });
  }
  /** Metres by which a pair may overlap at the begin. */
  function bears({ layers }: ILooseRule): number {
    return layers.reduce((sum, { pressed: { greatest } }) => sum + greatest, distance);
  }
  /** What carries an end or a solid. Movers and rigid bodies share one count. */
  function keyOf(rigid: number, mover: number): number {
    return rigid >= 0 ? -1 - rigid : mover;
  }
  function keysOf({ rigid, mover, points }: ILooseEnd): readonly number[] {
    return points.length > 0 ? [] : [keyOf(rigid, mover)];
  }
  const keys: readonly number[] = solids.map(({ rigid }, solid) => keyOf(rigid, carriers[solid]));

  const marks: Uint8Array = state.marks.slice();
  const anchors: Float64Array = state.anchors.slice();
  const holders: Map<number, Set<number>> = new Map();
  function add(point: number, key: number): void {
    holders.set(point, (holders.get(point) ?? new Set<number>()).add(key));
  }
  for (const { point, mover } of ties) add(point, mover);
  const held: [number, number][] = [];
  const bonds: Float64Array = state.bonds.slice();
  for (const [hold, { a, b, directions, turns, rows }] of holds.entries()) {
    if (system.holds[hold] < 0) {
      bonds.fill(0, 4 * hold, 4 * hold + 4);
      continue;
    }
    // What holds an attitude alone lies nowhere.
    if (directions.length > 0 || rows.some(({ axis }) => axis < 3)) {
      for (const point of [...a.points, ...b.points]) for (const key of [...keysOf(a), ...keysOf(b)]) add(point, key);
      for (const first of keysOf(a)) for (const other of keysOf(b)) held.push([first, other]);
    }
    if (!turns || bonds.subarray(4 * hold, 4 * hold + 4).some((value) => value !== 0)) continue;
    const [near, far] = [a, b].map((end) => readFrameTurn(readEnd(one, end, state.places, state.rigids, second).frame!));
    bonds.set(multiplyTurns([-far[0], -far[1], -far[2], far[3]], near), 4 * hold);
  }

  const read: readonly AutoMoviePhysicsClearanceReading.IReading[] = readPairs(one, pairs, state.places, state.rigids, second);
  const sunk: Float64Array = state.sunk.slice();
  const depths: Map<string, number> = new Map();
  for (const [index, { points, solid }] of pairs.entries()) if (points.length === 1) depths.set(`${points[0]}/${solid}`, -read[index].distance);
  for (const [index, { slot, points, solid, cord, rule }] of pairs.entries()) {
    const gap: number = read[index].distance;
    if (points.some((point) => holders.get(point)?.has(keys[solid]))) marks[slot] = gap > 0 ? 0 : 2;
    else if ((marks[slot] === 1 || marks[slot] === 5) && rule.kind !== "meets") marks[slot] = 0;
    else if (marks[slot] === 3 && rule.kind !== "sticks") marks[slot] = 2;
    /** By how much this piece or point would push, beyond what its ends do. */
    const own: number = -gap - (points.length > 1 ? Math.max(0, ...points.map((point) => depths.get(`${point}/${solid}`) ?? 0)) : 0);
    const deeper: boolean = gap < -bears(rule);
    if (marks[slot] === 2 || rule.kind !== "meets") sunk[slot] = 0;
    // A measured layer bears by its depth, as long as it can be so deep.
    else if (begins) sunk[slot] = rule.layers.length === 0 || deeper ? Math.max(0, own) : 0;
    if (marks[slot] !== 0 || rule.kind === "passes") continue;
    if (begins) {
      if (!deeper) continue;
      overlap(-gap, rule.kind === "sticks" ? "sticks" : "keeps", `${namePart(cords[cord].part)} and ${namePart(solids[solid].part)}`);
      if (rule.kind !== "sticks") continue;
      const { rigid, shift } = solids[solid];
      const frame: Float64Array = rigid < 0 ? readMover(movers[carriers[solid]], null, second, "right") : readRigidFrame(one, state.rigids, rigid, second, shift);
      const at: number = 3 * points[0];
      marks[slot] = 3;
      anchors.set(turnInto(frame, 0, state.places[at] - frame[0], state.places[at + 1] - frame[1], state.places[at + 2] - frame[2]), 3 * slot);
      continue;
    }
    // What lay in the solid from the begin on is no new overlap.
    const lay: boolean = sunk[slot] > 0 || points.some((point) => sunk[point * solids.length + solid] > 0);
    if ((lay ? own - sunk[slot] : -gap) <= distance) continue;
    marks[slot] = 2;
    sunk[slot] = 0;
  }

  const loosed: Set<number> = new Set();
  const laid: ILooseSpot[] = [];
  for (const { meet: { a, b, rule }, gap, contacts, side } of readMeets(one, meets, state.places, state.rigids, second, state.spots, distance)) {
    if (side && !state.spots.some((spot) => spot.a === a && spot.b === b && spot.kind === "side")) laid.push(side);
    const pair: number = a * solids.length + b;
    const own: readonly string[] = state.spots.filter((spot) => spot.a === a && spot.b === b && isPoint(spot)).map(({ kind }) => kind);
    const keeps: boolean = held.some(([first, other]) => (first === keys[a] && other === keys[b]) || (first === keys[b] && other === keys[a]));
    if (gap > 0 || rule.kind === "passes") continue;
    const fresh: boolean = own.every((kind) => kind === "passes");
    const firm: boolean = rule.kind === "meets" && rule.layers.length === 0;
    if (keeps || state.loosed.has(pair) || (own.includes("sticks") && rule.kind !== "sticks")) loosed.add(pair);
    else if (begins) {
      const deeper: boolean = fresh && gap < -bears(rule);
      if (deeper) overlap(-gap, firm ? "keeps" : "passes", `${namePart(solids[a].part)} and ${namePart(solids[b].part)}`);
      if (firm) laid.push(...contacts.filter(({ depth }) => depth > 0).map(({ id, depth }): ILooseSpot => ({ a, b, id, kind: "lies", slip: [0, 0, 0], foot: [0, 0, 0], sunk: depth, slides: false })));
      else if (deeper) loosed.add(pair);
    } else if (fresh && gap < -distance) loosed.add(pair);
  }
  for (const [names, { depth, lies }] of deep)
    report.tell("conflict", [second, depth], "parts that are apart at the begin", `${names} overlap by ${depth} metres at second ${second}. ${SAID[lies]}.`, "Lay them apart, or state that they pass each other.");
  const kinds: Record<string, string> = { meets: "touches", sticks: "sticks", passes: "passes" };
  const spots = [...state.spots, ...laid].filter(({ a, b, kind }) => kind === "side" ||
    !loosed.has(a * solids.length + b) && meets.some((meet) => meet.a === a && meet.b === b && kinds[meet.rule.kind] === (kind === "lies" || kind === "rolls" ? "touches" : kind)));
  return { marks, anchors, spots, loosed, bonds, sunk };
}
