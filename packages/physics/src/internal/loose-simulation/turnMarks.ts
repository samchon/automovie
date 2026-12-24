import type { IAutoMovieStagingResult } from "@automovie/interface";

import { refuseInfluence } from "../influence/refuseInfluence";
import type { ILooseCase } from "./ILooseCase";
import type { ILooseEnd } from "./ILooseEnd";
import type { ILooseSpan } from "./ILooseSpan";
import type { ILooseSpot } from "./ILooseSpot";
import type { ILooseState } from "./ILooseState";
import type { ILooseRule } from "./ILooseRule";
import { LOOSE } from "./LOOSE";
import { isPoint } from "./isPoint";
import { multiplyTurns } from "./multiplyTurns";
import { namePart } from "./namePart";
import { readEnd } from "./readEnd";
import { readFrameTurn } from "./readFrameTurn";
import { readMeets } from "./readMeets";
import { readPairs } from "./readPairs";

/**
 * Bring what is kept of touches and holds in line with what holds from a known second on.
 *
 * What holds a thing lies in touch with it, so both do not push each other until they were
 * once apart. The same goes for a pair that passed until now and overlaps.
 *
 * @param begins Whether the request begins here without a state before. Then an overlap that
 *   nobody explained is refused, because nobody knows its side. One within the tolerance
 *   stays and pushes nothing. In a measured layer the overlap is what bears the load, so it
 *   pushes from the begin, down to the depth that no force passes.
 */
export function turnMarks(
  one: ILooseCase,
  { pairs, meets, system }: ILooseSpan,
  state: ILooseState,
  second: number,
  begins: boolean,
): IAutoMovieStagingResult<Pick<ILooseState, "marks" | "spots" | "loosed" | "bonds" | "sunk">> {
  const { ties, holds, cords, distance, solids, carriers } = one;
  function overlap(gap: number, names: readonly [string, string]): ReturnType<typeof refuseInfluence> {
    return refuseInfluence(LOOSE, "conflict", [second, gap], "parts that are apart at the begin", `${names[0]} and ${names[1]} overlap by ${-gap} metres at second ${second}.`, "Lay them apart, or state that they pass each other.");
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
  const holders: Map<number, Set<number>> = new Map();
  function add(point: number, key: number): void {
    holders.set(point, (holders.get(point) ?? new Set<number>()).add(key));
  }
  for (const { point, mover } of ties) add(point, mover);
  const held: [number, number][] = [];
  const bonds: Float64Array = state.bonds.slice();
  for (const [hold, { a, b, turns }] of holds.entries()) {
    if (system.holds[hold] < 0) {
      bonds.fill(0, 4 * hold, 4 * hold + 4);
      continue;
    }
    for (const point of [...a.points, ...b.points]) for (const key of [...keysOf(a), ...keysOf(b)]) add(point, key);
    for (const first of keysOf(a)) for (const other of keysOf(b)) held.push([first, other]);
    if (!turns || bonds.subarray(4 * hold, 4 * hold + 4).some((value) => value !== 0)) continue;
    const [near, far] = [a, b].map((end) => readFrameTurn(readEnd(one, end, state.places, state.rigids, second).frame!));
    bonds.set(multiplyTurns([-far[0], -far[1], -far[2], far[3]], near), 4 * hold);
  }

  const read = readPairs(one, pairs, state.places, state.rigids, second);
  if (!read.success) return read;
  const sunk: Float64Array = state.sunk.slice();
  const depths: Map<string, number> = new Map();
  for (const [index, { points, solid }] of pairs.entries()) if (points.length === 1) depths.set(`${points[0]}/${solid}`, -read.value[index].distance);
  for (const [index, { slot, points, solid, cord, rule }] of pairs.entries()) {
    const gap: number = read.value[index].distance;
    if (points.some((point) => holders.get(point)?.has(keys[solid]))) marks[slot] = gap > 0 ? 0 : 2;
    else if (marks[slot] === 1 && rule.kind !== "meets") marks[slot] = 0;
    else if (marks[slot] === 3 && rule.kind !== "sticks") marks[slot] = 2;
    if (marks[slot] === 2 || rule.kind !== "meets" || rule.layers.length > 0) sunk[slot] = 0;
    else if (begins)
      // As much as this piece or point would push by, beyond what its ends do.
      sunk[slot] = Math.max(0, -gap - (points.length > 1 ? Math.max(0, ...points.map((point) => depths.get(`${point}/${solid}`) ?? 0)) : 0));
    if (marks[slot] !== 0 || gap >= -(begins ? bears(rule) : distance) || rule.kind === "passes") continue;
    if (begins) return overlap(gap, [namePart(cords[cord].part), namePart(solids[solid].part)]);
    marks[slot] = 2;
    sunk[slot] = 0;
  }

  const met = readMeets(one, meets, state.places, state.rigids, second, state.spots, distance);
  if (!met.success) return met;
  const loosed: Set<number> = new Set();
  const laid: ILooseSpot[] = [];
  for (const { meet: { a, b, rule }, gap, contacts, side } of met.value) {
    if (side && !state.spots.some((spot) => spot.a === a && spot.b === b && spot.kind === "side")) laid.push(side);
    const pair: number = a * solids.length + b;
    const own: readonly string[] = state.spots.filter((spot) => spot.a === a && spot.b === b && isPoint(spot)).map(({ kind }) => kind);
    const keeps: boolean = held.some(([first, other]) => (first === keys[a] && other === keys[b]) || (first === keys[b] && other === keys[a]));
    if (gap > 0 || rule.kind === "passes") continue;
    if (keeps || state.loosed.has(pair) || (own.includes("sticks") && rule.kind !== "sticks")) loosed.add(pair);
    else if (own.every((kind) => kind === "passes") && gap < -(begins ? bears(rule) : distance)) {
      if (begins) return overlap(gap, [namePart(solids[a].part), namePart(solids[b].part)]);
      loosed.add(pair);
    } else if (begins && rule.kind === "meets" && rule.layers.length === 0)
      laid.push(...contacts.filter(({ depth }) => depth > 0).map(({ id, depth }): ILooseSpot => ({ a, b, id, kind: "lies", slip: [0, 0, 0], foot: [0, 0, 0], sunk: depth })));
  }
  const kinds: Record<string, string> = { meets: "touches", sticks: "sticks", passes: "passes" };
  const spots = [...state.spots, ...laid].filter(({ a, b, kind }) => kind === "side" ||
    !loosed.has(a * solids.length + b) && meets.some((meet) => meet.a === a && meet.b === b && kinds[meet.rule.kind] === (kind === "lies" || kind === "rolls" ? "touches" : kind)));
  return { success: true, value: { marks, spots, loosed, bonds, sunk } };
}
