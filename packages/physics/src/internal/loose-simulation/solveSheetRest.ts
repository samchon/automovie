import type { IAutoMovieStagedCurve } from "@automovie/interface";

import { turnVector } from "../influence/turnVector";
import type { ILooseCase } from "./ILooseCase";
import type { ILooseClose } from "./ILooseClose";
import type { ILooseRule } from "./ILooseRule";
import type { ILooseRun } from "./ILooseRun";
import type { ILooseSettling } from "./ILooseSettling";
import type { ILooseSheet } from "./ILooseSheet";
import type { ILooseSpan } from "./ILooseSpan";
import type { ILooseState } from "./ILooseState";
import type { ILooseSweep } from "./ILooseSweep";
import type { ISheetRelaxing } from "./ISheetRelaxing";
import { boundLooseLinks } from "./boundLooseLinks";
import { buildBoxTree } from "./buildBoxTree";
import { createCloseCollector } from "./createCloseCollector";
import { isSoft } from "./isSoft";
import { keepLeans } from "./keepLeans";
import { measurePair } from "./measurePair";
import { meshSweepCost } from "./meshSweepCost";
import { placeLooseLinks } from "./placeLooseLinks";
import { prepareSheetRelaxing } from "./prepareSheetRelaxing";
import { pressFacets } from "./pressFacets";
import { readEnd } from "./readEnd";
import { readMover } from "./readMover";
import { readWalls } from "./readWalls";
import { searchMeshes } from "./searchMeshes";

/**
 * Seek where a sheet rests that nothing rubs, in a few long steps.
 *
 * Its rest is the least of its stretch, shear, bend and weight among all places that its contacts and holds admit. Points
 * that a hold makes one are one from the begin. In each step the contacts are looked at once, and then all places go
 * together to the least of the step, and no farther than what was looked at.
 *
 * Its inertia carries what hangs free down as a whole, which no force between neighbours does. A place that goes against
 * what pulls it stops at once and for itself, so nothing swings and no sleeve decides for a hem.
 *
 * It rests when the way of a step, and all that would follow if it went on to shrink as it did, is within the tolerance.
 *
 * @returns The places, or `null` where the rest was not found or something acts that the potential does not tell.
 * @reference D. Baraff and A. Witkin, Large steps in cloth simulation, SIGGRAPH 1998
 * @reference H. Jonsson, G. Mills and K. W. Jacobsen, Nudged elastic band method for finding minimum energy paths of
 *   transitions, 1998: a speed that is dropped where it goes against its force
 */
export function solveSheetRest(
  one: ILooseCase,
  { meshes: span }: ILooseSpan,
  state: ILooseState,
  { longest, way }: ILooseSettling,
  budget: { left: number },
): Float64Array | null {
  const { props, meshes, masses, solids, distance, holds, rigids, movers, carriers } = one;
  const { gravity, interval: { start } } = props;
  if (!span || !meshes || !state.swept || one.matters.length !== 1 || meshes.sheets.length !== 1 ||
    props.start !== "settled" || props.changes.length || props.laws.length || one.laws.length || one.pushes.length ||
    rigids.length || one.ties.length || span.pins.length || span.holds.length !== holds.length || span.passes.size ||
    state.swept.glues.length || state.swept.lips.length || state.swept.wear.some((v) => v !== 0) ||
    props.bodies.some(({ shape, moves, pieces }) => shape.length || moves?.length || !pieces ||
      !still(pieces.place) || !still(pieces.attitude) || pieces.coordinates.length) ||
    movers.some(({ move }) => !still(move.place) || !still(move.attitude)) ||
    props.contacts.some(({ breaks, during }) => breaks !== null || during.start > start || during.end < start + longest) ||
    [...span.walls.values(), ...span.crosses.values()].some((row) =>
      !firm(row.rule) || row.runs?.some(({ rule }) => !firm(rule)))) return null;
  const { sheet, fabrics } = meshes.sheets[0]!;
  const declared = sheet.sheet;
  if (declared.breaks !== undefined || declared.weaker || declared.yields !== undefined || declared.pressure ||
    declared.carries || sheet.areas.some((a) => a <= 0) || masses.some((m) => m <= 0) ||
    fabrics.some(({ stretch, across, shear, contraction }) =>
      contraction !== null || stretch === null || across === null || shear === null)) return null;

  const points: number = masses.length;
  const roots: Int32Array = Int32Array.from({ length: points }, (_, point) => point);
  function rootOf(point: number): number {
    while (roots[point] !== point) point = roots[point]!;
    return point;
  }
  const leveled: { readonly point: number; readonly plane: readonly [number, number, number, number] }[] = [];
  const pairs: { readonly a: number; readonly b: number; readonly gap: number }[] = [];
  /** Points that are to be one and stand apart. */
  const ties: (readonly [number, number])[] = [];
  for (const { a, b, directions, during, turns, rows, over, breaks, yields, gap } of holds) {
    if (turns || rows.length || over || breaks || yields || during.start > start || during.end < start + longest ||
      a.site || b.site || a.along || b.along || a.made || b.made || a.points.length !== 1 || a.weights[0] !== 1) return null;
    if (b.points.length === 1 && b.weights[0] === 1 && directions.length === 9 &&
      directions.every((v, i) => v === (i % 4 === 0 ? 1 : 0))) {
      if (gap !== undefined) pairs.push({ a: a.points[0]!, b: b.points[0]!, gap });
      else if (measurePair(state.places, a.points[0]!, b.points[0]!) > distance) ties.push([a.points[0]!, b.points[0]!]);
      else roots[rootOf(a.points[0]!)] = rootOf(b.points[0]!);
    } else if (b.mover >= 0 && directions.length === 3) {
      const { place, frame } = readEnd(one, b, state.places, state.rigids, start);
      const own = { x: directions[0]!, y: directions[1]!, z: directions[2]! };
      const [x, y, z]: readonly number[] = frame ? turnVector(frame, own, 1) : [own.x, own.y, own.z];
      leveled.push({ point: a.points[0]!, plane: [x!, y!, z!, x! * place[0] + y! * place[1] + z! * place[2]] });
    } else return null;
  }
  // Nothing at all bears its weight.
  const weighs: boolean = gravity.x !== 0 || gravity.y !== 0 || gravity.z !== 0;
  if (weighs && leveled.length === 0 && solids.length === 0) return null;

  // Points that a hold makes one share a place.
  const nodes: Int32Array = new Int32Array(points).fill(-1);
  let count: number = 0;
  for (let point: number = 0; point < points; ++point) {
    const root: number = rootOf(point);
    if (nodes[root]! < 0) nodes[root] = count++;
    nodes[point] = nodes[root]!;
  }
  const sizes: Float64Array = new Float64Array(count);
  const weights: Float64Array = new Float64Array(count);
  for (let point: number = 0; point < points; ++point) {
    ++sizes[nodes[point]!]!;
    weights[nodes[point]!]! += masses[point]!;
  }
  for (let point: number = 0; point < points; ++point) if (span.lightness[point] === 0) weights[nodes[point]!] = 0;
  const levels: Float64Array = new Float64Array(4 * count);
  for (const { point, plane } of leveled) {
    const at: number = 4 * nodes[point]!;
    const stated: boolean = levels[at] !== 0 || levels[at + 1] !== 0 || levels[at + 2] !== 0;
    if (stated && plane.some((v, k) => Math.abs(levels[at + k]! - v) > (k < 3 ? 4 * Number.EPSILON : distance))) return null;
    // Two points that are one keep the middle of their levels.
    levels.set([plane[0], plane[1], plane[2], stated ? (plane[3] + levels[at + 3]!) / 2 : plane[3]], at);
  }

  const shape: ILooseSheet = span.shape(start).sheets[0]!;
  let spacing: number = 0;
  for (let at: number = 0; at < meshes.edges.length; at += 2)
    spacing += 2 * measurePair(state.places, meshes.edges[at]!, meshes.edges[at + 1]!) / meshes.edges.length;
  // What falls freely goes in the first step as far as it may until the next look, however heavy it is.
  const pull: number = Math.sqrt(gravity.x * gravity.x + gravity.y * gravity.y + gravity.z * gravity.z);
  const relaxing: ISheetRelaxing = prepareSheetRelaxing(shape, fabrics, nodes, count, weights, [gravity.x, gravity.y, gravity.z],
    weighs ? Math.sqrt(ROAMS * spacing / pull) : STEP);
  const corners: number = meshes.facets.length;
  const limit: number = Math.min(way, distance);
  const walls: Float64Array = new Float64Array(4 * count);
  const nearest: Float64Array = new Float64Array(count);
  const now: Float64Array = new Float64Array(3 * points);
  const places: Float64Array = new Float64Array(3 * count);
  gather(state.places);
  const looked: Float64Array = places.slice();
  const last: Float64Array = places.slice();
  /** Where the last step went, before it was put out of its contacts. */
  const went: Float64Array = places.slice();
  /** How far each place goes on in a step by its speed. */
  const moves: Float64Array = new Float64Array(3 * count);
  const frames: ILooseRun["frames"] = solids.map((_, solid) => {
    const own: Float64Array = readMover(movers[carriers[solid]!]!, null, start, "right");
    return [own, own];
  });
  const room: ILooseRun["room"] = { gaps: NONE, spots: NONE, points: new Map(), facets: new Map(), frontiers: new Map() };
  let close: readonly ILooseClose[] = [];
  /** What of the sheet touches the solids, or soon may. */
  const leans: ILooseRun.ILean[] = [];
  /** The same from the looks before, for each pair. */
  const kept: Map<number, readonly ILooseRun.ILean[]> = new Map();
  /** Metres that a place may go until the contacts are looked at again. */
  let roam: number = ROAMS * spacing;
  const ways: number[] = [];
  /** Whether the last step went as far as it asked. */
  let known: boolean = false;
  for (let look: number = 0; look < LOOKS; ++look) {
    went.set(places);
    let farthest: number = 0;
    for (let node: number = 0; node < count; ++node) farthest = Math.max(farthest, wayOf(places, looked, node));
    if (look > 0) roam = Math.min(ROAMS * spacing, Math.max(distance, 4 * farthest));
    meet();
    farthest = 0;
    for (let node: number = 0; node < count; ++node) {
      farthest = Math.max(farthest, wayOf(places, looked, node));
      // What pulls into a contact and is put back each time has no speed.
      if (look > 0) carry(node);
    }
    looked.set(places);
    if (look > 0) ways.push(farthest);
    const verdict: boolean = known && rests(ways, limit);
    if (budget.left < 0) return null;
    spread();
    if (verdict) return now;
    relaxing.look(now, places, moves);
    // What of the sheet is near itself and the solids.
    const gaps: readonly ISheetRelaxing.IGap[] = [
      ...[...close, ...keepLeans(kept, leans, now, roam)].map(({ points: own, shares, up, need }): ISheetRelaxing.IGap =>
        ({ nodes: own.map((point) => nodes[point]!), shares, up, need, even: false })),
      ...listTies(),
    ];
    for (let round: number = 0; round < ROUNDS; ++round) {
      last.set(places);
      const { turns, whole }: ISheetRelaxing.IDescent =
        relaxing.descend(places, { levels, walls, gaps: pairs.length ? [...gaps, ...listPairs()] : gaps });
      known = whole;
      budget.left -= turns * meshSweepCost(corners, 0, points, 0);
      for (let node: number = 0; node < count; ++node) bind(node);
      part();
      let left: number = 0;
      for (let node: number = 0; node < count; ++node) {
        bind(node);
        left = Math.max(left, wayOf(places, last, node));
      }
      if (whole && left <= SHARE * limit) break;
    }
  }
  return null;

  /** What draws the points together that are to be one, in each step no farther than a place may go. */
  function listTies(): readonly ISheetRelaxing.IGap[] {
    return ties.flatMap(([a, b]): ISheetRelaxing.IGap[] => {
      const [p, q]: [number, number] = [nodes[a]!, nodes[b]!];
      const long: number = measurePair(looked, p, q);
      const share: number = long > roam ? 1 - roam / long : 0;
      return AXES.map((up, axis) =>
        ({ nodes: [p, q], shares: [1, -1], up, need: share * (looked[3 * p + axis]! - looked[3 * q + axis]!), even: true }));
    });
  }

  /** The pairs as they stand. */
  function listPairs(): readonly ISheetRelaxing.IGap[] {
    return pairs.flatMap(({ a, b, gap }): ISheetRelaxing.IGap[] => {
      const [p, q]: [number, number] = [nodes[a]!, nodes[b]!];
      const long: number = measurePair(places, p, q);
      const wayAt = (axis: number): number => (places[3 * p + axis]! - places[3 * q + axis]!) / long;
      return long > 0 ? [{ nodes: [p, q], shares: [1, -1], up: [wayAt(0), wayAt(1), wayAt(2)], need: gap, even: true }] : [];
    });
  }

  /** Let a place go on as it went in the last step, or stop it where nothing drives it on along its way. */
  function carry(node: number): void {
    const at: number = 3 * node;
    const way: number = wayOf(places, looked, node);
    let gains: number = 0;
    for (let k: number = at; k < at + 3; ++k) gains += (places[k]! - looked[k]!) * (places[k]! - looked[k]! - moves[k]!);
    // What put it out of a contact gives it no speed.
    const from: Float64Array = wayOf(went, looked, node) < way ? went : places;
    for (let k: number = at; k < at + 3; ++k) moves[k] = gains > DRIVES * way * way ? from[k]! - looked[k]! : 0;
  }

  /** Keep a place on its planes, and within what was looked at. */
  function bind(node: number): void {
    if (weights[node] === 0) return;
    const [at, four]: [number, number] = [3 * node, 4 * node];
    const gone: number = wayOf(places, looked, node);
    if (gone > roam)
      for (let k: number = at; k < at + 3; ++k) places[k] = looked[k]! + (roam / gone) * (places[k]! - looked[k]!);
    const short: number = walls[four + 3]! - walls[four]! * places[at]! - walls[four + 1]! * places[at + 1]! - walls[four + 2]! * places[at + 2]!;
    if (short > 0) for (let axis: number = 0; axis < 3; ++axis) places[at + axis]! += short * walls[four + axis]!;
    const off: number = levels[four + 3]! - levels[four]! * places[at]! - levels[four + 1]! * places[at + 1]! - levels[four + 2]! * places[at + 2]!;
    for (let axis: number = 0; axis < 3; ++axis) places[at + axis]! += off * levels[four + axis]!;
  }

  /** Move apart what of the sheet comes too close, and pairs to their distance. */
  function part(): void {
    for (const { points: own, shares, up, need } of close) {
      let [gap, light]: [number, number] = [0, 0];
      for (let k: number = 0; k < own.length; ++k) {
        const node: number = nodes[own[k]!]!;
        const at: number = 3 * node;
        gap += shares[k]! * (up[0] * places[at]! + up[1] * places[at + 1]! + up[2] * places[at + 2]!);
        if (weights[node]! > 0) light += shares[k]! * shares[k]!;
      }
      if (gap >= need || light === 0) continue;
      const by: number = (need - gap) / light;
      for (let k: number = 0; k < own.length; ++k) {
        const node: number = nodes[own[k]!]!;
        if (weights[node] === 0) continue;
        for (let axis: number = 0; axis < 3; ++axis) places[3 * node + axis]! += by * shares[k]! * up[axis]!;
      }
    }
    for (const { a, b, gap } of pairs) {
      const [p, q]: [number, number] = [nodes[a]!, nodes[b]!];
      const long: number = measurePair(places, p, q);
      const movable: number = Math.sign(weights[p]!) + Math.sign(weights[q]!);
      if (long === 0 || movable === 0) continue;
      const by: number = (gap - long) / (long * movable);
      for (let axis: number = 0; axis < 3; ++axis) {
        const goes: number = by * (places[3 * p + axis]! - places[3 * q + axis]!);
        if (weights[p]! > 0) places[3 * p + axis]! += goes;
        if (weights[q]! > 0) places[3 * q + axis]! -= goes;
      }
    }
  }

  /** Look at everything that the sheet may touch before the next look, and take it out of what it touches now. */
  function meet(): void {
    spread();
    walls.fill(0);
    nearest.fill(Infinity);
    leans.length = 0;
    const poses: Float64Array | undefined = one.links && solids.length > 0 ? placeLooseLinks(one, now, state.rigids, start) : undefined;
    if (poses) {
      const boxes: Float64Array = boundLooseLinks(one, now, state.rigids, start).subarray(0, 6 * solids.length);
      const tree = span!.solidTreeCache.tree ??= buildBoxTree(boxes);
      const { pairs: near, readings } = readWalls(one, span!, now, state.rigids, start, roam, room, poses, boxes, tree);
      for (let k: number = 0; k < near.length; ++k) {
        const { distance: gap, normal: { x, y, z } } = readings[k]!;
        const { item, solid } = near[k]!;
        const node: number = nodes[item]!;
        if (!(gap < roam)) continue;
        const at: number = 3 * item;
        const need: number = x * now[at]! + y * now[at + 1]! + z * now[at + 2]! - gap;
        // One wall is kept to exactly, and each further one like a triangle.
        leans.push({
          pair: (corners / 3 + item) * solids.length + solid, points: [item], shares: [1], up: [x, y, z], need,
          at: [now[at]! - gap * x, now[at + 1]! - gap * y, now[at + 2]! - gap * z],
        });
        if (gap >= nearest[node]!) continue;
        nearest[node] = gap;
        walls.set([x, y, z, need], 4 * node);
      }
      for (let node: number = 0; node < count; ++node) bind(node);
      spread();
      const sweep: ILooseSweep = {
        length: 1, places: now, before: now.slice(), lightness: span!.lightness, forces: new Float64Array(3 * points),
        states: state.rigids, inerts: NONE, thrusts: NONE, moved: NONE,
      };
      pressFacets({
        one, meshes: span!, sweep, from: state, kept: state, end: start, frames, radii: one.radii, room, left: new Map(), glues: [],
        touches: new Map(), laps: new Map(), bounces: [], loosened: [], unlapped: [],
        poses: placeLooseLinks(one, now, state.rigids, start), solidBoxes: boxes, solidTree: tree, leans: { within: roam, list: leans },
      });
      gather(now);
      spread();
    }
    const collector = createCloseCollector({ one, meshes: span!, sweep: { before: now }, from: state, radii: one.radii, glues: [] }, roam);
    const found = searchMeshes(one, span!, now, roam, collector);
    close = collector.close;
    budget.left -= meshSweepCost(corners, span!.pairCount, points, (found.corners.length + found.edges.length) / 2);
    part();
  }

  /** Give each point the place that it shares. */
  function spread(): void {
    for (let point: number = 0; point < points; ++point)
      for (let axis: number = 0; axis < 3; ++axis) now[3 * point + axis] = places[3 * nodes[point]! + axis]!;
  }

  /** Give each place the middle of its points. */
  function gather(all: Float64Array): void {
    places.fill(0);
    for (let point: number = 0; point < points; ++point)
      for (let axis: number = 0; axis < 3; ++axis) places[3 * nodes[point]! + axis]! += all[3 * point + axis]! / sizes[nodes[point]!]!;
  }
}

/**
 * Tell from the ways of the steps whether the sheet rests.
 *
 * What still follows is the sum of all later ways, by the share to which they shrank over the last steps.
 */
function rests(ways: readonly number[], limit: number): boolean {
  const own: number = ways[ways.length - 1] ?? Infinity;
  // Not even as many such ways as there are steps lead out of the tolerance.
  if (own * LOOKS <= limit) return true;
  if (own > limit || ways.length <= SPAN) return false;
  // The fourth root, since the last way stands four steps behind.
  const share: number = Math.sqrt(Math.sqrt(own / ways[ways.length - 1 - SPAN]!));
  return share < 1 && (own * share) / (1 - share) <= limit;
}

/** Steps over which the shrinking of the way is read. */
const SPAN: number = 4;

/** Seconds of a step without weight, one picture. */
const STEP: number = 1 / 60;

/** Steps after which a sheet without rest is given up. A bound on the work. */
const LOOKS: number = 160;

/** Descents in each step at most, since the slope and what the walls bar change on the way. A bound on the work. */
const ROUNDS: number = 6;

/**
 * Share by which a way has to grow in a step for its speed to be kept. A sheet that slides along a frictionless solid
 * goes on for ever otherwise.
 */
const DRIVES: number = 1 / 100;

/** Share of the tolerance below which the way of a descent ends the step. */
const SHARE: number = 1 / 4;

/** Share of an edge that a place goes at most until the next look, so that nothing passes what was not looked at. */
const ROAMS: number = 1 / 2;

const AXES: readonly (readonly [number, number, number])[] = [[1, 0, 0], [0, 1, 0], [0, 0, 1]];

const NONE: Float64Array = new Float64Array(0);

/** Metres between a place in two lists. */
function wayOf(places: Float64Array, others: Float64Array, node: number): number {
  const [x, y, z]: [number, number, number] = [places[3 * node]! - others[3 * node]!, places[3 * node + 1]! - others[3 * node + 1]!, places[3 * node + 2]! - others[3 * node + 2]!];
  return Math.sqrt(x * x + y * y + z * z);
}

function still(curve: IAutoMovieStagedCurve | null): boolean {
  return curve !== null && curve.times.length === 2 && curve.coefficients.every((v, k) => k % 4 === 0 || v === 0);
}

function firm(rule: ILooseRule): boolean {
  return rule.kind === "meets" && rule.friction === 0 && rule.breaks === null && !isSoft(rule);
}
