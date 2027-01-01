import { AutoMovieGeometryMath } from "@automovie/geometry";

import type { AutoMoviePhysicsClearanceProof } from "../../services/AutoMoviePhysicsClearanceProof";
import type { IClearanceEnd } from "./IClearanceEnd";
import type { IClearanceFinding } from "./IClearanceFinding";
import type { IClearancePose } from "./IClearancePose";
import type { IClearanceWalk } from "./IClearanceWalk";
import type { IPartBounds } from "./IPartBounds";
import { boundBoxWidth } from "./boundBoxWidth";
import { boundPartTravel } from "./boundPartTravel";
import { deeperBreach } from "./deeperBreach";
import { placeClearancePose } from "./placeClearancePose";
import { preparePartBounds } from "./preparePartBounds";
import { lowerSum } from "./lowerSum";
import { readClearanceEnd } from "./readClearanceEnd";
import { readClosedDistance } from "./readClosedDistance";
import { turnsInItself } from "./turnsInItself";
import { upperSum } from "./upperSum";
import type { IClearancePart } from "./IClearancePart";

/**
 * Walk a domain of any number of parameters from the centres of boxes.
 *
 * With `R` the greatest travel of the points of both parts from the centre to any place
 * in the box, the excess stays within `e(centre) - R` and `e(centre) + R`. A box that
 * this does not settle is halved across the parameter that adds most to `R`, the first
 * of equal ones.
 *
 * Every place in the box is reached from its centre by one half of each range. So `R`
 * adds the greater half of every parameter, each asked alone.
 *
 * A box in which a closed distance cannot come within `open` of 0 is dropped, by the same
 * bound. A pose that closes them as well as that may be wrong by as much, so it is a breach
 * only when it misses the gap by the slack and `open` together. What is called clear needs
 * no such part, because the bound of a box holds for every pose in it. So a box may
 * be halved for its pairs or for such a distance, and it is halved for the one whose
 * travel is nearer to what settles it. A box whose pairs are clear says nothing about the
 * closed distances. It waits, and when no admitted pose has been met at the end, one is
 * looked for in the boxes that wait.
 *
 * At its resolution a box is not halved further for the closed distances, and an admitted
 * pose may lie in it. That says nothing of whether one does. So as long as none is known,
 * one is looked for near the first of these boxes, the second, the fourth and so on.
 *
 * @returns Whether the poses were enough. If not, every box that is still open stands
 *   among those that are not proven.
 */
export function proveOverBox(walk: IClearanceWalk): boolean {
  const { props, links, pairs, closed, open, findings, work, shapes } = walk;
  const { slack, most, domain, resolution, empty, close } = props;
  const count: number = domain.length;
  /** The moves of the whole box, then those by each parameter alone. */
  const moves: readonly Float64Array[] = Array.from(
    { length: count + 1 },
    () => new Float64Array(3 * links.length),
  );
  const halves: readonly [Float64Array, Float64Array] = [
    new Float64Array(3 * links.length),
    new Float64Array(3 * links.length),
  ];
  const lowScratch: Float64Array = new Float64Array(count);
  const highScratch: Float64Array = new Float64Array(count);
  const scratch: Float64Array = new Float64Array(3);
  /** The places at the centre of the box that is looked at. */
  let middle: Float64Array = new Float64Array(0);
  let activePose: IClearancePose | null = null;
  let activeFrom: Float64Array = new Float64Array(0);
  let activeTo: Float64Array = new Float64Array(0);
  const rootStaticLinks: Uint8Array = new Uint8Array(links.length);
  let rootStaticReady: boolean = false;
  const domainTurnsCache: Map<IClearancePart, Map<number, boolean>> = new Map();
  let lastMiddle: Float64Array | null = null;
  const middleTurnsCache: Map<IClearancePart, Map<number, boolean>> = new Map();
  function turnsCheck(
    link: number,
    part: IClearancePart,
    first: Float64Array,
  ): boolean {
    if (part.axes === null) return false;
    let chainStatic: boolean = rootStaticReady;
    if (chainStatic) {
      for (
        let k: number = part.link;
        k !== link && k >= 0;
        k = links[k]!.parent
      ) {
        if (rootStaticLinks[k] === 0) {
          chainStatic = false;
          break;
        }
      }
    }
    if (chainStatic) {
      let byLink = domainTurnsCache.get(part);
      if (byLink === undefined) {
        byLink = new Map();
        domainTurnsCache.set(part, byLink);
      }
      const cached = byLink.get(link);
      if (cached !== undefined) return cached;
      const result: boolean = turnsInItself(links, link, part, first, scratch);
      byLink.set(link, result);
      return result;
    }
    if (lastMiddle !== first) {
      lastMiddle = first;
      middleTurnsCache.clear();
    }
    let byLink = middleTurnsCache.get(part);
    if (byLink === undefined) {
      byLink = new Map();
      middleTurnsCache.set(part, byLink);
    }
    const cached = byLink.get(link);
    if (cached !== undefined) return cached;
    const result: boolean = turnsInItself(links, link, part, first, scratch);
    byLink.set(link, result);
    return result;
  }
  /** By each entry of `moves` from there, first for each pair and then for each closed distance. */
  // Every axis uses the same (part, common carrier) slots. Only the
  // movement and its per-box values differ.
  const ordered = closed.length === 0 ? pairs : [...pairs, ...closed];
  const travels: IPartBounds[] = [];
  for (const [axis, own] of moves.entries()) {
    const bound = (part: IClearancePart, common: number): number =>
      shapes !== undefined && !part.measured && activePose !== null
        ? axis === 0
          ? shapes.boxTravelOf(
              part,
              common,
              activePose,
              activeFrom,
              activeTo,
              own,
              scratch,
              turnsCheck,
            )
          : ((): number => {
              const k: number = axis - 1;
              lowScratch.set(activePose.at);
              highScratch.set(activePose.at);
              lowScratch[k] = activeFrom[k]!;
              highScratch[k] = activeTo[k]!;
              return shapes.boxTravelOf(
                part,
                common,
                activePose,
                lowScratch,
                highScratch,
                own,
                scratch,
                turnsCheck,
              );
            })()
        : boundPartTravel(
            links,
            part,
            common,
            middle,
            middle,
            own,
            scratch,
            turnsCheck,
          );
    travels.push(axis === 0 ? preparePartBounds(ordered, bound) : travels[0]!.fork(bound));
  }
  const whole: IPartBounds = travels[0]!;
  /** The travel that settles each pair in the box that was read last, not above 0 when none does. */
  const rooms: Float64Array = new Float64Array(pairs.length);
  // An admitted centre can be the only witness, on the common face of both children.
  const worst: IClearanceEnd["breach"][] = pairs.map(() => null);
  let placed: number = 0;
  /** Whether an admitted pose is known, or cannot be ruled out. */
  let admitted: boolean = false;
  /** How many boxes were read at their resolution while no admitted pose was known. */
  let looked: number = 0;
  /** Which of them is the next near which one is looked for. */
  let asked: number = 1;
  const stack: IBox[] = [
    {
      from: Float64Array.from(domain, (range) => range.from),
      to: Float64Array.from(domain, (range) => range.to),
      pairs: [...pairs.keys()],
    },
  ];
  /** Boxes that ask nothing more of any pair, and may hold no admitted pose. */
  const waiting: IBox[] = [];
  while (stack.length > 0 || (!admitted && waiting.length > 0)) {
    const last: boolean = stack.length === 0;
    const boxes: IBox[] = last ? waiting : stack;
    const box: IBox = boxes.pop()!;
    if (box.across === undefined && empty !== undefined && empty(box.from, box.to)) continue;
    if (placed >= most) {
      boxes.push(box);
      break;
    }
    const centre: Float64Array = box.from.map(
      (from, k) => from + (box.to[k]! - from) / 2,
    );
    // A box that waited was read at its centre before. Only a closed pose near it is left to ask.
    if (box.across !== undefined) {
      admitted = closeNear(centre) !== null;
      if (!admitted) boxes.push(...halve(box, centre, box.across, box.pairs));
      continue;
    }
    ++placed;
    const pose: IClearancePose = placeClearancePose(walk, centre);
    middle = pose.places;
    activePose = pose;
    activeFrom = box.from;
    activeTo = box.to;
    measure(box, centre);
    if (!rootStaticReady) {
      const rootMoves = moves[0]!;
      for (let l: number = 0; l < links.length; ++l)
        rootStaticLinks[l] =
          rootMoves[3 * l] === 0 && rootMoves[3 * l + 1] === 0 ? 1 : 0;
      rootStaticReady = true;
    }
    for (const bounds of travels) bounds.renew();
    /** What the travel of each closed distance may not reach if the box is to be dropped. */
    const misses: readonly number[] = closed.map(
      (_, index) => lowerSum(Math.abs(readClosedDistance(closed, pose, index)), -open),
    );
    // A measured distance can overflow, and an infinite one proves no opening.
    if (
      misses.some(
        (miss, index) =>
          miss === Infinity || whole.of(pairs.length + index) < 0,
      )
    ) {
      for (const index of box.pairs) {
        const finding: IClearanceFinding = findings[index]!;
        if (finding.done) continue;
        finding.admitted = true;
        finding.least = -Infinity;
        finding.spans.push(markCause({
          from: box.from,
          to: box.to,
          least: -Infinity,
          worst: witness(index, box.from, box.to),
          missed: UNREAD,
        }, "unsupported"));
      }
      continue;
    }
    if (
      closed.some((_, index) => whole.of(pairs.length + index) < misses[index]!)
    )
      continue;
    admitted ||= pose.counts;
    // A side that no number divides counts as fine.
    const fine: boolean = centre.every(
      (value, k) => upperSum(box.to[k]!, -box.from[k]!) <= resolution[k]! ||
        value <= box.from[k]! || value >= box.to[k]!,
    );
    const read: IRead = { box, pose, fine };
    const kept: number[] = last
      ? []
      : box.pairs.filter((index) => !settles(index, read));
    // As finely as it is looked for, nothing keeps the closed distances from 0 here.
    if (fine && !walk.met && ++looked === asked) {
      asked *= 2;
      nearest(read);
    }
    admitted ||= fine;
    if (kept.length === 0 && (admitted || (last && nearest(read) !== null))) continue;
    const goals: readonly IGoal[] = [
      ...closed.map((_, index): IGoal => ({ times: timesOf(whole.of(pairs.length + index), misses[index]!), pairs: [pairs.length + index] })),
      ...(kept.length === 0 ? [] : [{
        times: kept.reduce((sum, index) => Math.max(sum, timesOf(whole.of(index), rooms[index]!)), 0),
        pairs: kept,
      }]),
    ];
    const across: number = widest(
      goals.reduce<IGoal | null>((best, goal) => best === null || goal.times <= best.times ? goal : best, null)?.pairs ?? [],
      box,
      centre,
    );
    // It keeps the parameter across which it will be halved, so it is not placed again.
    if (kept.length === 0 && !last) waiting.push({ ...box, across });
    else boxes.push(...halve(box, centre, across, last ? box.pairs : kept));
  }
  for (const box of [...stack].reverse()) leaveOpen(box, true);
  // Whether these hold any admitted pose is not known, and they are clear if they do.
  if (!admitted)
    for (const box of [...waiting].reverse()) leaveOpen(box, false);
  for (const [index, finding] of findings.entries()) {
    finding.admitted = admitted || finding.spans.length > 0;
    if (worst[index]) finding.observed = worst[index]!;
  }
  return stack.length === 0 && (admitted || waiting.length === 0);

  function leaveOpen({ from, to, pairs: left }: IBox, unknown: boolean): void {
    for (const index of left) {
      const finding: IClearanceFinding = findings[index]!;
      if (finding.done) continue;
      if (unknown) finding.least = -Infinity;
      finding.spans.push(markCause({
        from,
        to,
        least: -Infinity,
        worst: witness(index, from, to),
        missed: UNREAD,
      }, unknown ? "budget" : "unresolved"));
    }
  }

  function markCause(
    span: AutoMoviePhysicsClearanceProof.ISpan,
    cause: AutoMoviePhysicsClearanceProof.ISpan["cause"],
  ): AutoMoviePhysicsClearanceProof.ISpan {
    if (cause !== undefined)
      Object.defineProperty(span, "cause", { value: cause, enumerable: false, configurable: true });
    return span;
  }

  function witness(
    index: number,
    from: Float64Array,
    to: Float64Array,
  ): IClearanceEnd["breach"] {
    const hit = worst[index];
    return hit && hit.at.every((value, k) => from[k]! <= value && value <= to[k]!)
      ? hit
      : null;
  }

  /** Close a pair in a box when it is clear there, or when halving would tell no more. */
  function settles(index: number, read: IRead): boolean {
    const { box: { from, to }, pose, fine } = read;
    const finding: IClearanceFinding = findings[index]!;
    if (finding.done) return true;
    const travel: number = whole.of(index);
    if (travel < 0) {
      rooms[index] = 0;
      finding.unbound = true;
      finding.admitted = true;
      finding.least = -Infinity;
      finding.spans.push(markCause({
        from,
        to,
        least: -Infinity,
        worst: witness(index, from, to),
        missed: UNREAD,
      }, "unsupported"));
      return true;
    }
    if (travel === Infinity) {
      rooms[index] = 0;
      finding.unbound ||= fine;
      if (!fine) return false;
      finding.admitted = true;
      finding.least = -Infinity;
      finding.spans.push(markCause({
        from,
        to,
        least: -Infinity,
        worst: witness(index, from, to),
        missed: UNREAD,
      }, "unsupported"));
      return true;
    }
    const basePair = pairs[index]!;
    let activePair = basePair;
    if (shapes !== undefined) {
      const resolved = shapes.resolvePair(basePair, pose);
      if (resolved.fault !== null) {
        rooms[index] = 0;
        finding.fault = resolved.fault;
        finding.done = true;
        return true;
      }
      activePair = resolved.pair;
    }
    const reading: IClearanceEnd = readClearanceEnd(
      activePair,
      pose,
      travel,
      slack,
      open,
      work,
    );
    // A distance can overflow, and an infinite one bounds nothing around the centre.
    if (AutoMovieGeometryMath.overflowsBinary64(reading.near)) {
      rooms[index] = 0;
      finding.admitted = true;
      finding.least = -Infinity;
      finding.spans.push(markCause({
        from,
        to,
        least: -Infinity,
        worst: witness(index, from, to),
        missed: UNREAD,
      }, "unresolved"));
      return true;
    }
    let { breach } = reading;
    let excess = reading.far;
    // At the last a place that misses the gap is moved until it is admitted.
    if (fine && !pose.counts && breach === null && reading.far < upperSum(finding.deepest, -slack)) {
      const near: IClearancePose | null = nearest(read);
      if (near !== null) {
        let nearPair = basePair;
        if (shapes !== undefined) {
          const resolved = shapes.resolvePair(basePair, near);
          if (resolved.fault !== null) {
            rooms[index] = 0;
            finding.fault = resolved.fault;
            finding.done = true;
            return true;
          }
          nearPair = resolved.pair;
        }
        const there: IClearanceEnd = readClearanceEnd(
          nearPair,
          near,
          0,
          slack,
          open,
          work,
        );
        breach = there.breach;
        excess = there.far;
        // Closing a loop can move the sample into a neighbouring box.
        // Its own admitted point is evidence, but not for this box.
        if (breach && !near.at.every((value, k) => from[k]! <= value && value <= to[k]!)) {
          finding.least = Math.min(finding.least, there.near);
          finding.deepest = Math.min(finding.deepest, excess);
          const deepest = deeperBreach(worst[index] ?? null, breach);
          if (deepest === breach)
            finding.spans.push(markCause({
              from: near.at,
              to: near.at,
              least: lowerSum(there.near, nearPair.gap),
              worst: breach,
              missed: UNREAD,
            }, "unresolved"));
          worst[index] = deepest;
          breach = null;
        }
      }
    }
    if (breach !== null) {
      finding.deepest = Math.min(finding.deepest, excess);
      worst[index] = deeperBreach(worst[index] ?? null, breach);
    }
    let low: number = lowerSum(reading.near, -travel);
    const deepFloor: number = finding.deepest < 0 ? upperSum(finding.deepest, -slack) : 0;
    // Once a breach is known, only a deeper one is looked for.
    rooms[index] = lowerSum(reading.near, -Math.min(-slack, deepFloor));
    if (!fine && travel > rooms[index]!) {
      const pair = pairs[index]!;
      if (pair.type !== "apart") return false;
      if (shapes !== undefined && shapes.isDynamicInBox(pair, pose, from, to))
        return false;
      const width: number = lowerSum(
        boundBoxWidth(
          links,
          pair,
          pose.places,
          reading.normal,
          moves[0]!,
          scratch,
        ),
        -pair.gap,
      );
      const threshold: number = finding.deepest < 0
        ? upperSum(finding.deepest, -slack)
        : -slack;
      if (width >= threshold) low = width;
      else return false;
    }
    finding.least = Math.min(finding.least, low);
    if (low >= -slack) return true;
    finding.spans.push(markCause({
      from, to, least: lowerSum(low, pairs[index]!.gap),
      worst: witness(index, from, to) ?? breach, missed: UNREAD,
    }, "unresolved"));
    return true;
  }

  /** Look once for an admitted pose near the centre of a box. */
  function nearest(read: IRead): IClearancePose | null {
    if (read.near === undefined) {
      read.near = read.pose.counts ? read.pose : closeNear(read.pose.at);
      admitted ||= read.near !== null;
    }
    return read.near;
  }

  /** Bring a place to where the closed distances are kept, `null` where that gives no admitted pose of the domain. */
  function closeNear(centre: Float64Array): IClearancePose | null {
    if (close === undefined) return null;
    // The closure solver may update its argument in place or return
    // reusable scratch. Neither may overwrite a retained box centre.
    const input: Float64Array = centre.slice();
    const at: Float64Array = close(input, open);
    if (at.length !== domain.length ||
      !domain.every((range, k) => range.from <= at[k]! && at[k]! <= range.to))
      return null;
    const pose: IClearancePose = placeClearancePose(walk, at === input ? at : at.slice());
    return pose.counts ? pose : null;
  }

  /** Both halves of a box across one parameter, the lower one last, so that it is taken first. */
  function halve(
    { from, to }: IBox,
    centre: Float64Array,
    across: number,
    own: readonly number[],
  ): readonly [IBox, IBox] {
    const [left, right]: readonly [Float64Array, Float64Array] = [
      to.slice(),
      from.slice(),
    ];
    left[across] = centre[across]!;
    right[across] = centre[across]!;
    return [
      { from: right, to, pairs: own },
      { from, to: left, pairs: own },
    ];
  }

  function timesOf(travel: number, room: number): number {
    return room > 0 ? travel / room : Infinity;
  }

  /**
   * The parameter that adds most to the travel of some pairs and can still be halved. Where
   * none of them adds any, it is the one that is farthest from its resolution.
   */
  function widest(
    asking: readonly number[],
    { from, to }: IBox,
    centre: Float64Array,
  ): number {
    let [most, steps]: [number, number] = [-1, -1];
    let across: number = 0;
    for (const [k, value] of centre.entries()) {
      if (value <= from[k]! || value >= to[k]!) continue;
      const left: number = upperSum(to[k]!, -from[k]!) / resolution[k]!;
      // Beyond its resolution a side is halved only when no other one is left.
      const part: number = left <= 1
        ? 0
        : asking.reduce(
            (sum, pair) => Math.max(sum, travels[k + 1]!.of(pair)),
            0,
          );
      if (part < most || (part === most &&
        (part > 0 ||
        left <= steps)))
        continue;
      [most, steps, across] = [part, left, k];
    }
    return across;
  }

  /** Ask for the moves of each parameter alone, on both sides of the centre, and add the greater ones. */
  function measure({ from, to }: IBox, centre: Float64Array): void {
    const [all, ...parts] = moves as readonly [Float64Array, ...Float64Array[]];
    all.fill(0);
    lowScratch.set(centre);
    highScratch.set(centre);
    let varying = false;
    for (const [k, part] of parts.entries()) {
      const ck: number = centre[k]!;
      lowScratch[k] = from[k]!;
      highScratch[k] = to[k]!;
      if ((from[k]!) === to[k]!) {
        part.fill(0);
        continue;
      }
      varying = true;
      if (from[k]! < ck) props.vary(lowScratch, centre, halves[0]);
      else halves[0].fill(0);
      if (ck < to[k]!) props.vary(centre, highScratch, halves[1]);
      else halves[1].fill(0);
      lowScratch[k] = ck;
      highScratch[k] = ck;
      for (const [at, value] of halves[0].entries()) {
        const other: number = halves[1][at]!;
        const combined: number =
          value >= 0 && other >= 0 ? Math.max(value, other) : -1;
        part[at] = combined;
        if (at % 3 < 2)
          all[at] = all[at]! < 0 || combined < 0 ? -1 : upperSum(all[at]!, combined);
      }
    }
    if (!varying) return;
    // How far a link stands from its turning point depends on all parameters together.
    props.vary(from, to, halves[0]);
    for (let at: number = 2; at < all.length; at += 3)
      for (const each of moves) each[at] = halves[0][at]!;
  }
}

/** The corners of a box are not read. */
const UNREAD: AutoMoviePhysicsClearanceProof.ISpan["missed"] = {
  from: null,
  to: null,
};

/** A box of the domain that is still open for some pairs. */
interface IBox {
  readonly from: Float64Array;
  readonly to: Float64Array;
  readonly pairs: readonly number[];

  /** The parameter across which a waiting box is halved. Absent in a box that was not read yet. */
  readonly across?: number;
}

/** What is read in one box. */
interface IRead {
  readonly box: IBox;

  /** The pose at its centre. */
  readonly pose: IClearancePose;

  /** Whether halving would tell no more. */
  readonly fine: boolean;

  /** The admitted pose that was looked for near the centre, or `null` when there is none. Absent before the first question. */
  near?: IClearancePose | null;
}

/** By how much a travel has to shrink before it settles something, and what travels. */
interface IGoal {
  /** The travel in units of the one that settles it. */
  readonly times: number;

  /** Numbers in the order of `travels`. */
  readonly pairs: readonly number[];
}
