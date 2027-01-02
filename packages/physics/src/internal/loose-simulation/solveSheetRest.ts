import { turnVector } from "../influence/turnVector";
import type { IBoxTree } from "./IBoxTree";
import type { ILooseCase } from "./ILooseCase";
import type { ILooseClose } from "./ILooseClose";
import type { ILooseRun } from "./ILooseRun";
import type { ILooseSettling } from "./ILooseSettling";
import type { ILooseSheet } from "./ILooseSheet";
import type { ILooseSpan } from "./ILooseSpan";
import type { ILooseState } from "./ILooseState";
import type { ILooseSweep } from "./ILooseSweep";
import type { ISheetRelaxing } from "./ISheetRelaxing";
import { boundLooseLinks } from "./boundLooseLinks";
import { contactOffset } from "./contactOffset";
import { createCloseCollector } from "./createCloseCollector";
import { fitBoxTree } from "./fitBoxTree";
import { keepLeans } from "./keepLeans";
import { listPierced } from "./listPierced";
import { measurePair } from "./measurePair";
import { meshSweepCost } from "./meshSweepCost";
import { nameRestHindrance } from "./nameRestHindrance";
import { placeLooseLinks } from "./placeLooseLinks";
import { prepareSheetFall } from "./prepareSheetFall";
import { prepareSheetLayout } from "./prepareSheetLayout";
import { prepareSheetRelaxing } from "./prepareSheetRelaxing";
import { pressFacets } from "./pressFacets";
import { readEnd } from "./readEnd";
import { readMover } from "./readMover";
import { readWalls } from "./readWalls";
import { visitMeshPairs } from "./visitMeshPairs";

/**
 * Seek where a sheet rests, in a few long steps.
 *
 * Its rest is the least of its stretch, shear, bend and weight among all places that its contacts and holds admit. Solids
 * that rub also hold it along themselves, by a share of what they bear. Where the sheet lies on itself nothing is held,
 * since a rest without that friction is one with it too.
 *
 * Points that a hold makes one are one from the begin, and one that something carries stays where that holds it. In each
 * step the contacts are looked at once, and then all places go together to the least of the step as its slope and its
 * stiffness show it from where they stand. Nothing seeks it any nearer, since only the last step has to end at rest. One
 * that leads farther than what was looked at is cut there, and one that leads much farther begins again with the time that
 * its way tells. One that takes the sheet through itself goes back until it does not. The next one lasts longer where the
 * potential lost what was promised, and shorter where it did not.
 *
 * Its inertia carries what hangs free down as a whole, which no force between neighbours does. A place that goes against
 * what pulls it stops at once and for itself, so nothing swings and no region decides for another.
 *
 * It rests when no place goes farther than the stated way in a step that lasts as long as a rest is watched. It never will
 * once nothing lies below it, and the search ends there.
 *
 * @returns The last places, out of all contacts, or the name of what acts and the potential does not tell. Steps of time
 *   know that, but no more about a rest than this search.
 * @reference D. Baraff and A. Witkin, Large steps in cloth simulation, SIGGRAPH 1998
 * @reference C. T. Kelley and D. E. Keyes, Convergence analysis of pseudo-transient continuation, SIAM J. Numerical
 *   Analysis 35, 1998: one Newton step for each step of time, which grows as the rest comes near
 * @reference D. W. Marquardt, An algorithm for least-squares estimation of nonlinear parameters, J. SIAM 11, 1963: what a
 *   step gains of its promise tells how much holds the next one back
 * @reference J. C. Simo and T. A. Laursen, An augmented Lagrangian treatment of contact problems involving friction,
 *   Computers and Structures 42, 1992: the pull along a solid is told anew with its push, and bounded by it
 * @reference [Codim-IPC](https://github.com/ipc-sim/Codim-IPC): that bound is read from the push of the step before
 * @reference H. Jonsson, G. Mills and K. W. Jacobsen, Nudged elastic band method for finding minimum energy paths of
 *   transitions, 1998: a speed that is dropped where it goes against its force
 */
export function solveSheetRest(
  one: ILooseCase,
  { meshes: span }: ILooseSpan,
  state: ILooseState,
  { longest, way: limit, lasts }: ILooseSettling,
  budget: { left: number },
): ISheetRest | string {
  const { props, meshes, masses, solids, distance, holds, movers, carriers } = one;
  const { gravity, interval: { start } } = props;
  const settlesWithoutStates: boolean =
    props.start === "settled" ||
    ("type" in props.start && props.start.states.length === 0);
  if (!span || !meshes || !state.swept || one.matters.length !== 1 || meshes.sheets.length !== 1 ||
    !settlesWithoutStates) return "anything but one cloth whose begin is not given";
  const hindrance: string | null = nameRestHindrance(
    one,
    span,
    state.swept,
    start,
    longest,
  );
  if (hindrance !== null) return hindrance;
  const { sheet, fabrics } = meshes.sheets[0]!;
  const declared = sheet.sheet;

  const points: number = masses.length;
  const roots: Int32Array = Int32Array.from(
    { length: points },
    (_, point) => point,
  );
  function rootOf(point: number): number {
    while (roots[point] !== point) point = roots[point]!;
    return point;
  }
  const leveled: { readonly point: number; readonly plane: readonly [number, number, number, number] }[] = [];
  const pairs: {
    readonly a: number;
    readonly b: number;
    readonly gap: number;
    readonly reaction?: { push: number; trial: number };
  }[] = [];
  /** Points that are to be one and stand apart. */
  const ties: (readonly [number, number])[] = [];
  const pinned: ReadonlySet<number> = new Set(span.pins.map(({ hold }) => hold));
  for (
    const [hold, { a, b, directions, during, turns, rows, over, breaks, yields, gap, contactGap }] of
    holds.entries()
  ) {
    if (breaks || during.start > start || during.end < start + longest) return HELD;
    // The point of a pin already lies where it is held, and nothing moves it.
    if (pinned.has(hold)) continue;
    if (turns || rows.length || over || yields || a.site || b.site || a.along || b.along || a.made || b.made || a.points.length !== 1 || a.weights[0] !== 1) return HELD;
    if (b.points.length === 1 && b.weights[0] === 1 && directions.length === 9 &&
      directions.every((v, i) => v === (i % 4 === 0 ? 1 : 0))) {
      if (gap !== undefined)
        pairs.push({
          a: a.points[0]!, b: b.points[0]!, gap,
          ...(contactGap && { reaction: { push: 0, trial: 0 } }),
        });
      else if (measurePair(state.places, a.points[0]!, b.points[0]!) > distance)
        ties.push([a.points[0]!, b.points[0]!]);
      else roots[rootOf(a.points[0]!)] = rootOf(b.points[0]!);
    } else if (b.mover >= 0 && directions.length === 3) {
      const { place, frame } = readEnd(
        one,
        b,
        state.places,
        state.rigids,
        start,
      );
      const own = { x: directions[0]!, y: directions[1]!, z: directions[2]! };
      const [x, y, z]: readonly number[] = frame
        ? turnVector(frame, own, 1)
        : [own.x, own.y, own.z];
      leveled.push({
        point: a.points[0]!,
        plane: [x!, y!, z!, x! * place[0] + y! * place[1] + z! * place[2]],
      });
    } else return HELD;
  }
  const weighs: boolean = gravity.x !== 0 || gravity.y !== 0 || gravity.z !== 0;

  // Points that a hold makes one share a place.
  const nodes: Int32Array = new Int32Array(points).fill(-1);
  let count: number = 0;
  for (let point: number = 0; point < points; ++point) {
    const root: number = rootOf(point);
    if (nodes[root]! < 0) nodes[root] = count++;
    nodes[point] = nodes[root]!;
  }
  /** How many of its points tell where a place is: those that something carries, or else all of them. */
  const sizes: Float64Array = new Float64Array(count);
  const weights: Float64Array = new Float64Array(count);
  for (let point: number = 0; point < points; ++point) weights[nodes[point]!]! += masses[point]!;
  for (let point: number = 0; point < points; ++point)
    if (span.led[point]) weights[nodes[point]!] = 0;
  const tells = (point: number): boolean => span.led[point]! || weights[nodes[point]!]! > 0;
  for (let point: number = 0; point < points; ++point) if (tells(point)) ++sizes[nodes[point]!]!;
  const levels: Float64Array = new Float64Array(4 * count);
  for (const { point, plane } of leveled) {
    if (weights[nodes[point]!] === 0) {
      const own: number = 3 * point;
      const off: number = plane[0] * state.places[own]! + plane[1] * state.places[own + 1]! + plane[2] * state.places[own + 2]! - plane[3];
      if (Math.abs(off) > distance) return "a level beside the place at which its point is carried";
    }
    const at: number = 4 * nodes[point]!;
    const stated: boolean = levels[at] !== 0 ||
      levels[at +
      1] !== 0 ||
      levels[at +
      2] !== 0;
    if (
      stated &&
      plane.some((v, k) => Math.abs(levels[at + k]! - v) > (k < 3 ? 4 * Number.EPSILON : distance))
    )
      return "two levels for one point";
    // Two points that are one keep the middle of their levels.
    levels.set(
      [
        plane[0],
        plane[1],
        plane[2],
        stated ? (plane[3] + levels[at + 3]!) / 2 : plane[3],
      ],
      at,
    );
  }

  const shape: ILooseSheet = span.shape(start).sheets[0]!;
  let spacing: number = 0;
  for (let at: number = 0; at < meshes.edges.length; at += 2)
    spacing +=
      2 * measurePair(state.places, meshes.edges[at]!, meshes.edges[at + 1]!) / meshes.edges.length;
  const pull: number = Math.sqrt(
    gravity.x * gravity.x + gravity.y * gravity.y + gravity.z * gravity.z,
  );
  const layout = prepareSheetLayout(
    shape,
    fabrics,
    nodes,
    count,
    [...ties, ...pairs.map(({ a, b }) => [a, b] as const)].map(([a, b]) => [
      nodes[a]!,
      nodes[b]!,
    ]),
  );
  const relaxing: ISheetRelaxing = prepareSheetRelaxing(layout, weights, [gravity.x, gravity.y, gravity.z]);
  const corners: number = meshes.facets.length;
  const walls: Float64Array = new Float64Array(4 * count);
  const nearest: Float64Array = new Float64Array(count);
  const now: Float64Array = new Float64Array(3 * points);
  const places: Float64Array = new Float64Array(3 * count);
  gather(state.places);
  const looked: Float64Array = places.slice();
  /** Where the last step went, before it was put out of its contacts. */
  const went: Float64Array = places.slice();
  /** Metres per second with which each place goes on. */
  const speeds: Float64Array = new Float64Array(3 * count);
  const frames: ILooseRun["frames"] = solids.map((_, solid) => {
    const own: Float64Array = readMover(
      movers[carriers[solid]!]!,
      null,
      start,
      "right",
    );
    return [own, own];
  });
  const room: ILooseRun["room"] = {
    gaps: NONE,
    spots: NONE,
    points: new Map(),
    facets: new Map(),
    frontiers: new Map(),
  };
  let close: readonly ILooseClose[] = [];
  /** What of the sheet touches the solids, or soon may. */
  const leans: ILooseRun.ILean[] = [];
  /** The same from the looks before, for each pair. */
  const kept: Map<number, readonly ILooseRun.ILean[]> = new Map();
  /** Newtons with which parts of the sheet were found to bear each other in the last step. */
  const pushes: Map<number, Map<number, number>> = new Map();
  /** The same along each axis for what draws points together that are to be one. */
  const pulls: Float64Array = new Float64Array(3 * ties.length);
  /** Metres that a place may go at most until the contacts are looked at again, and how far that reaches now. */
  const most: number = ROAMS * spacing;
  let roam: number = most;
  /** Seconds in which what falls freely goes half as far, however heavy it is. */
  const falls: number = weighs ? Math.sqrt(roam / (2 * pull)) : STEP;
  /** Seconds of the next step, and of the last one. */
  let [seconds, took]: [number, number] = [falls, falls];
  /** Whether the last step gained what it promised, so its speeds go on, and whether it also went its whole way. */
  let [keeps, solved]: [boolean, boolean] = [false, false];
  /** Seconds that a step lasts at least whose way tells a rest. Without weight nothing says where the slack of a sheet lies. */
  const watched: number = weighs ? lasts : STEP;
  /** Metres per second with which the fastest place went in the last step, and before it one that falls freely in the first. */
  let fastest: number = pull * falls;
  /** Whether nothing can bear it any more. A level always does. */
  const fallsOn = weighs && leveled.length === 0
    ? prepareSheetFall(declared, nodes, weights, [
        ...ties.map(([a, b]) => ({ a: nodes[a]!, b: nodes[b]!, long: measurePair(state.places, a, b) })),
        ...pairs.map(({ a, b, gap }) => ({ a: nodes[a]!, b: nodes[b]!, long: gap })),
      ], [gravity.x, gravity.y, gravity.z])
    : null;
  let poses: Float64Array | undefined;
  /** Six numbers for the box of each solid. */
  let boxes: Float64Array = NONE;
  /** The tree of the request, fitted to these boxes. The solids stand, so it is fitted once. */
  let tree: IBoxTree | undefined;
  let projection: ILooseSweep | undefined;
  // Once accepted, the projected trial becomes the next immutable
  // backing reference. Its crossing names remain valid until then.
  let acceptedCrossings: readonly string[] | undefined;
  for (let look: number = 0; look < LOOKS && budget.left >= 0; ++look) {
    // What gets faster goes by the square of the time. A step that was held back tells nothing about the way of the next one.
    // What a tie draws together goes as far as the tie lets it, whatever way the last step went.
    if (keeps)
      roam =
        Math.min(most, Math.max(distance, roam / 4, Math.min(most / 2, openOf()), (2 * goneFrom(looked) * seconds * seconds) / (took * took)));
    if (look > 0) arrive();
    else {
      meet();
      spread();
    }
    if (look > 0) {
      const rest: ISheetRest | null = checkStep();
      if (rest) return rest;
      // A clipped or backed step never reached the trial that gave this reaction.
      if (solved)
        for (const { reaction } of pairs)
          if (reaction) reaction.push = reaction.trial;
      for (let node: number = 0; node < count; ++node) carry(node);
    }
    looked.set(places);
    if (fallsOn && leans.length === 0 && fallsOn(places, speeds, boxes, roam))
      return { places: now, moves: fastest };
    // What of the sheet is near itself and the solids. Each goes on with the push that it had.
    const beside: readonly ILooseRun.ILean[] = keepLeans(kept, leans);
    const selves: readonly ISheetRelaxing.IGap[] = close.map((one) =>
      gapOf(one, pushOf(one)),
    );
    // What a solid bears it also holds along itself, by its push from the step before.
    const leaning: readonly ISheetRelaxing.IGap[] = beside.map((one) => {
      const gap = gapOf(one, one.push ?? 0);
      if (!(one.friction > 0)) return gap;
      one.pull ??= new Float64Array(3);
      return { ...gap, rub: { most: one.friction * (one.push ?? 0), pull: one.pull } };
    });
    const bearing: readonly ISheetRelaxing.IGap[] = [...selves, ...leaning];
    let gain: number = 0;
    /** How much of its way a step may go. */
    let share: number = 1;
    let begun: number = 0;
    // Without welds each point was numbered as its own node, in order.
    relaxing.look(count === points ? places : now, places);
    for (;; ++begun) {
      if (budget.left < 0) return leave();
      relaxing.pace(speeds, seconds);
      const found: ISheetRelaxing.IDescent = relaxing.descend(places, {
        levels,
        gaps: [...bearing, ...listTies(), ...listPairs()],
      });
      budget.left -= found.turns * meshSweepCost(corners, 0, points, 0);
      gain = found.gain;
      // A rejected step leaves no new places to project. Try a shorter time without carrying its speed.
      if (!found.accepted) {
        share = 1;
        break;
      }
      // Measure every fastener before projecting any of their shared endpoints.
      for (const { a, b, gap, reaction } of pairs)
        if (reaction)
          reaction.trial = reaction.push + relaxing.tight * (gap - measurePair(places, nodes[a]!, nodes[b]!));
      pair();
      share = Math.min(1, roam / goneFrom(looked));
      if (!weighs || share >= CUT || begun === BEGINS) break;
      // It went where nothing was looked at. What gets faster goes by the square of the time, so its way tells the time that it has.
      // Without weight a strained sheet lets go as far in a shorter time, so its step is cut at once and the next one lasts as long.
      seconds *= Math.sqrt(share);
      places.set(looked);
    }
    // A share of a way that gains does so too where the potential has one least, as near to a rest.
    if (share < 1)
      for (let k: number = 0; k < places.length; ++k)
      places[k] = looked[k]! + share * (places[k]! -
      looked[k]!);
    took = share * seconds;
    fastest = goneFrom(looked) / took;
    keeps = gain >= POOR;
    solved = keeps && share === 1;
    if (solved) {
      // The pushes are told anew only where the places were found for the old ones.
      relaxing.press(places);
      tighten();
    }
    // The inertia of a step holds the places where the slope still tells the truth. So a step that gained what it promised
    // may last for longer, up to a time in which a cloth swings to its rest, and one that did not has to be shorter.
    if (!keeps) seconds = took / 2;
    else if (share < 1 && weighs) seconds = took;
    else if (gain >= GOOD && begun === 0)
      seconds = Math.min(weighs ? LONGEST : STEP, 2 * seconds);
    if (seconds < falls / LEAST) return leave();
    pushes.clear();
    for (const [k, { push }] of selves.entries()) {
      if (push === 0) continue;
      const [first, second]: readonly [number, number] = keysOf(close[k]!);
      const own: Map<number, number> = pushes.get(first) ?? new Map();
      pushes.set(first, own.set(second, push));
    }
    for (const [k, { push }] of leaning.entries()) {
      const lean: ILooseRun.ILean = beside[k]!;
      // A sliding facet can alternate between supporting edges. Average the old
      // and trial reactions to suppress that oscillation in unloaded relaxation.
      // Release inactive contacts immediately and keep the full load for friction.
      lean.push = !weighs && lean.friction === 0 && push > 0
        ? (lean.push ?? 0) / 2 + push / 2
        : push;
    }
  }
  return leave();

  /** Test the projected displacement over a full watched step. */
  function checkStep(): ISheetRest | null {
    if (solved && took >= watched) {
      const way: number = goneFrom(looked);
      if (way <= limit && shut()) {
        const missed: number = missedLevel(places);
        if (missed <= distance) return { places: now, moves: null };
        // A free ply can still follow a held one until the greatest error stops decreasing.
        if (way <= distance && missed >= missedLevel(looked))
          return { places: now, moves: fastest, missed };
      }
    }
    return null;
  }

  /** Project the final trial even when the work budget ran out before a complete step. */
  function leave(): ISheetRest {
    arrive();
    const rest: ISheetRest | null = budget.left >= 0 ? checkStep() : null;
    return rest ?? { places: now, moves: fastest };
  }

  /**
   * End a step out of its contacts, and go back by half of its way for as long as the sheet goes through itself there. What
   * did so once would stay so, since the places tell on which side of each other its parts lie.
   */
  function arrive(): void {
    went.set(places);
    meet();
    let before: ReadonlySet<string> | undefined;
    for (let back: number = 1;; ++back) {
      const found = listCrossed(places);
      if (!crossesAnew(found)) {
        acceptedCrossings = found;
        return;
      }
      for (let k: number = 0; k < went.length; ++k)
        went[k] = looked[k]! + (back < BACKS ? (went[k]! - looked[k]!) / 2 : 0);
      places.set(went);
      took /= 2;
      solved = false;
      meet();
      if (back < BACKS) continue;
      places.set(looked);
      spread();
      return;
    }

    /** Whether an edge goes through a triangle that it did not go through at the last look. */
    function crossesAnew(found: readonly string[]): boolean {
      if (found.length === 0) return false;
      if (acceptedCrossings === undefined) {
        acceptedCrossings = listCrossed(looked);
        // The trial scan already filled now, except when this first comparison overwrote it.
        spread();
      }
      if (!acceptedCrossings.length) return true;
      const prior: ReadonlySet<string> = before ?? (before = new Set(acceptedCrossings));
      return found.some((name) => !prior.has(name));
    }
  }

  /** Name each edge with each triangle that it goes through. */
  function listCrossed(all: Float64Array): readonly string[] {
    budget.left -= meshSweepCost(corners, 0, points, 0);
    spread(all);
    return listPierced(one, span!.crosses, now, span!.piercedCache).map(
      ({ points: own }) => own.join(),
    );
  }

  /** Metres that a place went at most. */
  function goneFrom(others: Float64Array): number {
    let far: number = 0;
    for (let node: number = 0; node < count; ++node)
      far = Math.max(far, wayOf(places, others, node));
    return far;
  }

  function pushOf(one: ILooseClose): number {
    if (pushes.size === 0) return 0;
    const [first, second]: readonly [number, number] = keysOf(one);
    return pushes.get(first)?.get(second) ?? 0;
  }

  /** What draws the points together that are to be one, and keeps them together. */
  function listTies(): readonly ISheetRelaxing.IGap[] {
    return ties.flatMap(([a, b], k): ISheetRelaxing.IGap[] => {
      const wants: readonly number[] = drawTie(k);
      return AXES.map((up, axis) => ({
        nodes: [nodes[a]!, nodes[b]!],
        shares: [1, -1],
        up,
        need: wants[axis]!,
        even: true,
        push: -pulls[3 * k + axis]!,
      }));
    });
  }

  /**
   * Read how the first point of a tie is to stand from the second after a step, in which both together go no farther than a
   * place may.
   */
  function drawTie(tie: number): readonly number[] {
    const [p, q]: readonly [number, number] = [
      3 * nodes[ties[tie]![0]]!,
      3 * nodes[ties[tie]![1]]!,
    ];
    const far: readonly number[] = [0, 1, 2].map(
      (axis) => looked[p + axis]! - looked[q + axis]!,
    );
    const long: number = Math.sqrt(
      far[0]! * far[0]! + far[1]! * far[1]! + far[2]! * far[2]!,
    );
    const draws: number = (most / 2) * Math.min(1, seconds / falls);
    return long > draws
      ? far.map((value) => (value * (long - draws)) / long)
      : [0, 0, 0];
  }

  /** Metres that the points of a tie are apart at most. */
  function openOf(): number {
    return ties.reduce(
      (far, [a, b]) => Math.max(far, measurePair(places, nodes[a]!, nodes[b]!)),
      0,
    );
  }

  /** A seam admits the thickness between its points. A tie with a length must keep that length after all projections. */
  function shut(): boolean {
    return ties.every(([a, b]) => measurePair(now, a, b) <= one.radii[a]! + one.radii[b]!) &&
      pairs.every(({ a, b, gap }) => Math.abs(measurePair(now, a, b) - gap) <= distance);
  }

  /** Separating plies and setting lengths can displace a held point. Check every level even where the descent uses their mean. */
  function missedLevel(all: Float64Array): number {
    let missed: number = 0;
    for (const { point, plane } of leveled) {
      const at: number = 3 * nodes[point]!;
      const off: number = plane[0] * all[at]! + plane[1] * all[at + 1]! + plane[2] * all[at + 2]! - plane[3];
      missed = Math.max(missed, Math.abs(off));
    }
    return missed;
  }

  /** Let each tie pull with what it misses. */
  function tighten(): void {
    for (const [k, [a, b]] of ties.entries()) {
      const wants: readonly number[] = drawTie(k);
      for (let axis: number = 0; axis < 3; ++axis)
        pulls[3 * k +
          axis]! +=
          relaxing.tight * (places[3 * nodes[a]! +
          axis]! -
          places[3 * nodes[b]! +
          axis]! -
          wants[axis]!);
    }
  }

  function gapOf(
    { points: own, shares, up, need, own: first }: Pick<ILooseClose, "points" | "shares" | "up" | "need"> & Partial<Pick<ILooseClose, "own">>,
    push: number,
  ): ISheetRelaxing.IGap {
    return {
      nodes: own.map((point) => nodes[point]!),
      ...(first !== undefined && { own: first }),
      shares,
      up,
      need,
      even: false,
      push,
    };
  }

  /** Numbers of a point and a triangle, or of two edges, by which their push is found again. */
  function keysOf(
    { points: [a, b, c, d], own }: ILooseClose,
  ): readonly [number, number] {
    return [((own - 1) * points + a!) * points + b!, c! * points + d!];
  }

  /** The pairs as they stand. */
  function listPairs(): readonly ISheetRelaxing.IGap[] {
    return pairs.flatMap(({ a, b, gap, reaction }): ISheetRelaxing.IGap[] => {
      const [p, q]: [number, number] = [nodes[a]!, nodes[b]!];
      const long: number = measurePair(places, p, q);
      const wayAt = (axis: number): number => (places[3 * p + axis]! - places[3 * q + axis]!) / long;
      // A step along the tangent plane can span many cloth thicknesses.
      // For the current unit direction n, |x - gap n| bounds the distance
      // error ||x| - gap| from above. Renew n each step so the fastening
      // can turn. Only the radial reaction carries over.
      if (reaction && long > 0)
        return AXES.map((up, axis) => ({
          nodes: [p, q], shares: [1, -1], up,
          need: gap * wayAt(axis), even: true, push: reaction.push * wayAt(axis),
        }));
      return long > 0
        ? [
            {
              nodes: [p, q],
              shares: [1, -1],
              up: [wayAt(0), wayAt(1), wayAt(2)],
              need: gap,
              even: true,
              push: 0,
            },
          ]
        : [];
    });
  }

  /** Let a place go on as it went in the last step, or stop it where nothing drives it on along its way. */
  function carry(node: number): void {
    const at: number = 3 * node;
    const way: number = wayOf(places, looked, node);
    let gains: number = 0;
    for (let k: number = at; k < at + 3; ++k)
      gains += (places[k]! -
      looked[k]!) * (places[k]! -
      looked[k]! -
      took * speeds[k]!);
    // What put it out of a contact gives it no speed.
    const from: Float64Array = wayOf(went, looked, node) < way ? went : places;
    for (let k: number = at; k < at + 3; ++k)
      speeds[k] =
        keeps && gains > DRIVES * way * way ? (from[k]! - looked[k]!) / took : 0;
  }

  /** Put a place on a plane, or on its outer side. */
  function lay(node: number, planes: Float64Array, outside: boolean): void {
    if (weights[node] === 0) return;
    const [at, four]: [number, number] = [3 * node, 4 * node];
    const off: number = planes[four +
      3]! -
      planes[four]! * places[at]! -
      planes[four +
      1]! * places[at +
      1]! -
      planes[four +
      2]! * places[at +
      2]!;
    if (outside && off <= 0) return;
    for (let axis: number = 0; axis < 3; ++axis)
      places[at +
      axis]! += off * planes[four +
      axis]!;
  }

  /** Move apart what of the sheet comes too close. */
  function part(): void {
    for (const { points: own, shares, up, need, own: first } of close) {
      const gap = up[0] * contactOffset(places, own, shares, first, 0, nodes) +
        up[1] * contactOffset(places, own, shares, first, 1, nodes) +
        up[2] * contactOffset(places, own, shares, first, 2, nodes);
      let light = 0;
      for (let k: number = 0; k < own.length; ++k) {
        const node: number = nodes[own[k]!]!;
        if (weights[node]! > 0) light += shares[k]! * shares[k]!;
      }
      if (gap >= need || light === 0) continue;
      const by: number = (need - gap) / light;
      for (let k: number = 0; k < own.length; ++k) {
        const node: number = nodes[own[k]!]!;
        if (weights[node] === 0) continue;
        for (let axis: number = 0; axis < 3; ++axis)
          places[3 * node +
          axis]! += by * shares[k]! * up[axis]!;
      }
    }
  }

  /** Move pairs to their distance. */
  function pair(): void {
    for (const { a, b, gap } of pairs) {
      const [p, q]: [number, number] = [nodes[a]!, nodes[b]!];
      const long: number = measurePair(places, p, q);
      const movable: number = Math.sign(weights[p]!) + Math.sign(weights[q]!);
      if (long === 0 || movable === 0) continue;
      const by: number = (gap - long) / (long * movable);
      for (let axis: number = 0; axis < 3; ++axis) {
        const goes: number = by *
          (places[3 * p +
          axis]! -
          places[3 * q +
          axis]!);
        if (weights[p]! > 0) places[3 * p + axis]! += goes;
        if (weights[q]! > 0) places[3 * q + axis]! -= goes;
      }
    }
  }

  /** Look at everything that the sheet may touch before the next look, and take it out of what it touches now. */
  function meet(): void {
    for (let node: number = 0; node < count; ++node) lay(node, levels, false);
    spread(places, poses);
    walls.fill(0);
    nearest.fill(Infinity);
    leans.length = 0;
    if (one.links && solids.length > 0) {
      // nameRestHindrance admitted one sheet and fixed supports. Only
      // the positions of its point balls change between contact queries.
      if (!poses || !tree) {
        poses = placeLooseLinks(one, now, state.rigids, start);
        boxes = boundLooseLinks(one, now, state.rigids, start, poses, solids.length);
        tree = fitBoxTree(span!.solidTreeCache, boxes);
      }
      const { pairs: near, readings } = readWalls(
        one,
        span!,
        now,
        state.rigids,
        start,
        roam,
        room,
        poses,
        boxes,
        tree,
      );
      for (let k: number = 0; k < near.length; ++k) {
        const { distance: gap, normal: { x, y, z } } = readings[k]!;
        const { item, solid, rule: { friction, kind } } = near[k]!;
        const node: number = nodes[item]!;
        if (kind === "passes" || readings[k]!.near >= roam || gap === Infinity) continue;
        const at: number = 3 * item;
        const need: number = x * now[at]! + y * now[at +
          1]! + z * now[at +
          2]! -
          gap;
        leans.push({
          pair: (corners / 3 + item) * solids.length + solid,
          points: [item],
          shares: [1],
          up: [x, y, z],
          need,
          gap,
          friction,
        });
        if (gap >= nearest[node]!) continue;
        nearest[node] = gap;
        walls.set([x, y, z, need], 4 * node);
      }
      for (let node: number = 0; node < count; ++node) {
        lay(node, walls, true);
        lay(node, levels, false);
      }
      spread();
      // The projection and its force accumulator belong to this solve.
      // No crossing reader from pressFacets escapes the static projection.
      projection ??= {
        length: 1,
        places: now,
        before: new Float64Array(now.length),
        lightness: span!.lightness,
        forces: new Float64Array(3 * points),
        states: state.rigids,
        inerts: NONE,
        thrusts: NONE,
        moved: NONE,
      };
      projection.before.set(now);
      projection.forces.fill(0);
      pressFacets({
        one,
        meshes: span!,
        sweep: projection,
        from: state,
        kept: state,
        end: start,
        frames,
        radii: one.radii,
        room,
        left: new Map(),
        glues: [],
        touches: new Map(),
        laps: new Map(),
        bounces: [],
        loosened: [],
        unlapped: [],
        poses,
        solidBoxes: boxes,
        solidTree: tree,
        leans: { within: roam, list: leans, kept },
      });
      gather(now);
      spread();
    }
    const collector = createCloseCollector(
      {
        one,
        meshes: span!,
        sweep: { before: now },
        from: state,
        radii: one.radii,
        glues: [],
      },
      roam,
    );
    const candidates: number = visitMeshPairs(one, span!, now, roam, collector);
    close = collector.close;
    budget.left -= meshSweepCost(corners, span!.pairCount, points, candidates);
    part();
    pair();
  }

  /** Give each point the place that it shares. Before reading contacts,
   * also refresh the point translations in the fixed support frames.
   */
  function spread(all: Float64Array = places, contacts?: Float64Array): void {
    for (let point = 0; point < points; ++point) {
      const source = 3 * nodes[point]!;
      const target = 3 * point;
      now[target] = all[source];
      now[target + 1] = all[source + 1];
      now[target + 2] = all[source + 2];
      if (!contacts) continue;
      const at = 7 * (solids.length + point);
      contacts[at] = now[target];
      contacts[at + 1] = now[target + 1];
      contacts[at + 2] = now[target + 2];
    }
  }

  /** Give each place the middle of the points that tell it. */
  function gather(all: Float64Array): void {
    places.fill(0);
    for (let point: number = 0; point < points; ++point) {
      if (!tells(point)) continue;
      for (let axis: number = 0; axis < 3; ++axis)
        places[3 * nodes[point]! +
        axis]! += all[3 * point +
        axis]! / sizes[nodes[point]!]!;
    }
  }
}

/** Where the search for a rest ended. */
interface ISheetRest {
  /** Three numbers for each point. */
  readonly places: Float64Array;

  /** `null` at rest, else the greatest speed of the last step in metres per second. */
  readonly moves: number | null;

  /** Metres by which the sheet still misses a held level when it stops moving. */
  readonly missed?: number;
}

/** Seconds of a step at most without weight, one picture. A pull goes through a whole cloth in it, and what is slack hardly drifts. */
const STEP: number = 1 / 60;

/** Steps after which a sheet without rest is given up. A bound on the work. */
const LOOKS: number = 480;

/** Share of its promise that a step has to gain, and that above which the next one lasts longer. The usual two of a region of trust. */
const [POOR, GOOD]: readonly [number, number] = [1 / 4, 3 / 4];

/** Share of its way from which on a step is cut where the look ends. One that went farther is solved anew in a shorter time. */
const CUT: number = 1 / 2;

/** How often one step begins again at most. What then still goes too far does not do so for its time, and is cut as it is. */
const BEGINS: number = 2;

/** How often a step goes back by half at most before the sheet stays where it was. What is left of half an edge then is thinner than a cloth. */
const BACKS: number = 8;

/** Share of the first step below which none is tried any more. */
const LEAST: number = 256;

/** Seconds of a step at most. A cloth two metres long swings through its rest in less. */
const LONGEST: number = 1;

/**
 * Share by which a way has to grow in a step for its speed to be kept. A sheet that slides along a frictionless solid
 * goes on for ever otherwise.
 */
const DRIVES: number = 1 / 100;

/** Share of an edge that a place goes at most until the next look, so that nothing passes what was not looked at. */
const ROAMS: number = 1 / 2;

const AXES: readonly (readonly [number, number, number])[] = [
  [1, 0, 0],
  [0, 1, 0],
  [0, 0, 1],
];

const NONE: Float64Array = new Float64Array(0);

/** What a hold does that no pair of points and no level tells. */
const HELD: string = "a hold that turns, breaks, gives way, does not last or joins more than two points";

/** Metres between a place in two lists. */
function wayOf(
  places: Float64Array,
  others: Float64Array,
  node: number,
): number {
  const [x, y, z]: [number, number, number] = [
    places[3 * node]! - others[3 * node]!,
    places[3 * node + 1]! - others[3 * node + 1]!,
    places[3 * node + 2]! - others[3 * node + 2]!,
  ];
  return Math.sqrt(x * x + y * y + z * z);
}
