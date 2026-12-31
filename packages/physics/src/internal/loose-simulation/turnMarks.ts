import type { AutoMoviePhysicsClearanceReading } from "../../services/AutoMoviePhysicsClearanceReading";
import { turnInto } from "../influence/turnInto";
import type { ILooseCase } from "./ILooseCase";
import type { ILooseEnd } from "./ILooseEnd";
import type { ILooseFresh } from "./ILooseFresh";
import type { ILooseGlue } from "./ILooseGlue";
import type { ILooseMark } from "./ILooseMark";
import type { ILoosePair } from "./ILoosePair";
import type { ILooseRule } from "./ILooseRule";
import type { ILooseSpan } from "./ILooseSpan";
import type { ILooseSpot } from "./ILooseSpot";
import type { ILooseState } from "./ILooseState";
import { isPoint } from "./isPoint";
import { leavesOf } from "./leavesOf";
import { multiplyTurns } from "./multiplyTurns";
import { namePart } from "./namePart";
import { placeLooseLinks } from "./placeLooseLinks";
import { readEnd } from "./readEnd";
import { readFrameTurn } from "./readFrameTurn";
import { readMeetGaps } from "./readMeetGaps";
import { readMeets } from "./readMeets";
import { readMover } from "./readMover";
import { readPairs } from "./readPairs";
import { readRigidFrame } from "./readRigidFrame";
import { thinMeshes } from "./thinMeshes";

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
  { pairs: strings, meets, system, meshes }: ILooseSpan,
  state: ILooseState,
  second: number,
  begins: boolean,
  fresh?: ILooseFresh,
): Pick<ILooseState, "marks" | "spots" | "loosed" | "bonds" | "swept"> {
  const { ties, holds, matters, strung, distance, solids, carriers, movers, report } = one;
  const freshRigids: Set<number> = new Set();
  if (fresh)
    for (const group of fresh.groups) {
      const { first, count } = one.groups[group];
      for (let k: number = 0; k < count; ++k) freshRigids.add(first + k);
    }
  const pairs: readonly ILoosePair[] = [...strings, ...(meshes?.pairs ?? [])];
  /** Holds that the small steps meet. */
  const swung: ReadonlySet<number> = new Set([
    ...(meshes?.holds ?? []),
    ...(meshes?.pins ?? []).map(({ hold }) => hold),
  ]);
  /** What sticks where it begins, of sheets and volumes. */
  const glues: ILooseGlue[] = [];
  /** The deepest overlap that is told of each two parts. */
  const deep: Map<string, { readonly depth: number; readonly lies: ILies }> = new Map();
  function overlap(depth: number, lies: ILies, names: string): void {
    if (depth > (deep.get(names)?.depth ?? 0)) deep.set(names, { depth, lies });
  }
  /** Metres by which a pair may overlap at the begin. */
  function bears({ layers }: ILooseRule): number {
    return layers.reduce(
      (sum, { pressed: { greatest } }) => sum + greatest,
      distance,
    );
  }
  /** What carries an end or a solid. Movers and rigid bodies share one count. */
  function keyOf(rigid: number, mover: number): number {
    return rigid >= 0 ? -1 - rigid : mover;
  }
  function keysOf(end: ILooseEnd): readonly number[] {
    return leavesOf(end, true).flatMap(
      ({ rigid, mover, points }) => (points.length > 0
        ? []
        : [keyOf(rigid, mover)]),
    );
  }
  const keys: readonly number[] = solids.map(({ rigid }, solid) =>
    keyOf(rigid, carriers[solid]),
  );

  const marks: Map<number, ILooseMark> = new Map(state.marks);
  const holders: Map<number, Set<number>> = new Map();
  function add(point: number, key: number): void {
    holders.set(point, (holders.get(point) ?? new Set<number>()).add(key));
  }
  for (const { point, mover } of ties) add(point, mover);
  const held = new Map<number, Set<number>>();
  const bonds: Float64Array = state.bonds.slice();
  for (const [hold, { a, b, over, directions, turns, rows }] of holds.entries()) {
    if (system.holds[hold] < 0 && !swung.has(hold)) {
      bonds.fill(0, 4 * hold, 4 * hold + 4);
      continue;
    }
    // What holds an attitude alone lies nowhere, and the ends of a way lie apart.
    if (!over && (directions.length > 0 || rows.some(({ axis }) => axis < 3))) {
      for (const { points } of [a, b].flatMap((end) => leavesOf(end, true)))
        for (
        const point of
        points
      )
        for (
        const key of
        [...keysOf(a), ...keysOf(b)]
      )
        add(point, key);
      for (const first of keysOf(a))
        for (const other of keysOf(b)) {
          const lesser = Math.min(first, other);
          const greater = Math.max(first, other);
          const row = held.get(lesser);
          if (row) row.add(greater);
          else held.set(lesser, new Set([greater]));
        }
    }
    if (
      !turns ||
      bonds.subarray(4 * hold, 4 * hold + 4).some((value) => value !== 0)
    )
      continue;
    const [near, far] = [a, b].map((end) =>
      readFrameTurn(
        readEnd(one, end, state.places, state.rigids, second).frame!,
      ),
    );
    bonds.set(
      multiplyTurns([-far[0], -far[1], -far[2], far[3]], near),
      4 * hold,
    );
  }

  const poses: Float64Array | undefined = one.links && pairs.length + meets.length > 0
    ? placeLooseLinks(one, state.places, state.rigids, second)
    : undefined;
  const read: readonly AutoMoviePhysicsClearanceReading.IReading[] = readPairs(
    one,
    pairs,
    state.places,
    state.rigids,
    second,
    undefined,
    poses,
  );
  const depths: Map<string, number> = new Map();
  for (const [index, { points, solid }] of pairs.entries())
    if (
    points.length ===
    1
  )
    depths.set(`${points[0]}/${solid}`, -read[index].distance);
  for (const [index, { slot, points, solid, cord, rule }] of pairs.entries()) {
    const gap: number = read[index].distance;
    const had: ILooseMark | undefined = marks.get(slot);
    let mark: number = had?.mark ?? 0;
    let sunk: number = had?.sunk ?? 0;
    if (points.some((point) => holders.get(point)?.has(keys[solid])))
      mark = gap > 0 ? 0 : 2;
    else if ((mark === 1 || mark === 5) && rule.kind !== "meets") mark = 0;
    else if (mark === 3 && rule.kind !== "sticks") mark = 2;
    /** By how much this piece or point would push, beyond what its ends do. */
    const own: number = -gap -
      (points.length > 1 ? Math.max(0, ...points.map((
      point,
    ) => depths.get(`${point}/${solid}`) ?? 0)) : 0);
    const pairBegins: boolean = begins ||
      (fresh?.matters.has(cord) ?? false) ||
      freshRigids.has(solids[solid].rigid);
    const deeper: boolean = gap < -bears(rule);
    if (mark === 2 || rule.kind !== "meets") sunk = 0;
    // A measured layer bears by its depth, as long as it can be so deep.
    else if (pairBegins)
      sunk = rule.layers.length === 0 || deeper ? Math.max(0, own) : 0;
    if (mark !== 0 || sunk > 0)
      marks.set(slot, { mark, anchor: had?.anchor ?? [0, 0, 0], sunk });
    else marks.delete(slot);
    if (mark !== 0 || rule.kind === "passes") continue;
    if (pairBegins) {
      if (!deeper) continue;
      overlap(
        -gap,
        rule.kind === "sticks" ? "sticks" : "keeps",
        `${namePart(matters[cord].part)} and ${namePart(solids[solid].part)}`,
      );
      if (rule.kind !== "sticks") continue;
      const { rigid, shift } = solids[solid];
      const frame: Float64Array = rigid < 0
        ? readMover(movers[carriers[solid]], null, second, "right")
        : readRigidFrame(one, state.rigids, rigid, second, shift);
      const at: number = 3 * points[0];
      const anchor: readonly [number, number, number] = turnInto(
        frame,
        0,
        state.places[at] - frame[0],
        state.places[at + 1] - frame[1],
        state.places[at + 2] - frame[2],
      );
      if (points[0] >= strung) {
        glues.push({
          statement: rule.statement,
          point: points[0],
          solid,
          points: [],
          weights: [],
          anchor,
          bears: Number.MAX_VALUE,
        });
        continue;
      }
      marks.set(slot, { mark: 3, anchor, sunk });
      continue;
    }
    // What lay in the solid from the begin on is no new overlap.
    const lay: boolean = sunk > 0 ||
      points.some((point) => (marks.get(point * solids.length + solid)?.sunk ?? 0) > 0);
    if ((lay ? own - sunk : -gap) <= distance) continue;
    marks.set(slot, { mark: 2, anchor: [0, 0, 0], sunk: 0 });
  }

  const loosed: Set<number> = new Set();
  const laid: ILooseSpot[] = [];
  const byPair = new Map<number, string[]>();
  const sides = new Map<number, ILooseSpot>();
  for (const spot of state.spots) {
    const pair = spot.a * solids.length + spot.b;
    if (spot.kind === "side") {
      if (!sides.has(pair)) sides.set(pair, spot);
    } else if (isPoint(spot)) {
      const list = byPair.get(pair);
      if (list) list.push(spot.kind);
      else byPair.set(pair, [spot.kind]);
    }
  }
  for (
    const { meet: { a, b, rule }, gap, contacts, side } of
    poses
      ? readMeets(
          one,
          readMeetGaps(one, meets, poses, distance),
          poses,
          state.spots,
          sides,
        )
      : []
  ) {
    const pair = a * solids.length + b;
    if (side && !sides.has(pair)) laid.push(side);
    if (gap > 0 || rule.kind === "passes") continue;
    const own = byPair.get(pair) ?? [];
    const keeps = held.get(Math.min(keys[a], keys[b]))?.has(Math.max(keys[a], keys[b]));
    const fresh: boolean = own.every((kind) => kind === "passes");
    const firm: boolean = rule.kind === "meets" && rule.layers.length === 0;
    const meetBegins: boolean = begins ||
      freshRigids.has(solids[a].rigid) ||
      freshRigids.has(solids[b].rigid);
    if (
      keeps ||
      state.loosed.has(pair) ||
      (own.includes("sticks") &&
      rule.kind !== "sticks")
    )
      loosed.add(pair);
    else if (meetBegins) {
      const deeper: boolean = fresh && gap < -bears(rule);
      if (deeper)
        overlap(-gap, firm ? "keeps" : "passes", `${namePart(solids[a].part)} and ${namePart(solids[b].part)}`);
      if (firm)
        laid.push(...contacts.filter(({ depth }) => depth > 0).map((
        { id, depth },
      ): ILooseSpot => ({ a, b, id, kind: "lies", slip: [0, 0, 0], foot: [0, 0, 0], sunk: depth, slides: false })));
      else if (deeper) loosed.add(pair);
    } else if (fresh && gap < -distance) loosed.add(pair);
  }
  for (const [names, { depth, lies }] of deep)
    report.tell("conflict", [second, depth], "parts that are apart at the begin", `${names} overlap by ${depth} metres at second ${second}. ${SAID[lies]}.`, "Lay them apart, or state that they pass each other.");
  const kinds: Record<string, string> = {
    meets: "touches",
    sticks: "sticks",
    passes: "passes",
  };
  const expected = new Map<number, string>();
  if (state.spots.length || laid.length)
    for (const { a, b, rule } of meets) expected.set(a * solids.length + b, kinds[rule.kind]);
  const spots = [...state.spots, ...laid].filter(({ a, b, kind }) => {
    if (kind === "side") return true;
    const pair = a * solids.length + b;
    return !loosed.has(pair) && expected.get(pair) === (kind === "lies" || kind === "rolls" ? "touches" : kind);
  });
  const { swept } = state;
  const thinned: ILooseState["swept"] = swept && meshes && (begins || (fresh !== undefined && fresh.matters.size > 0))
    ? thinMeshes(
        one,
        meshes,
        state,
        swept,
        second,
        begins ? undefined : fresh?.matters,
      )
    : swept;
  return {
    marks,
    spots,
    loosed,
    bonds,
    swept: thinned && glues.length > 0
      ? { ...thinned, glues: [...thinned.glues, ...glues] }
      : thinned,
  };
}
