import { lowerSum } from "../clearance/lowerSum";
import { upperProduct } from "../clearance/upperProduct";
import { upperSum } from "../clearance/upperSum";
import type { ICrossedEdge } from "./ICrossedEdge";
import type { ICrossingDirection } from "./ICrossingDirection";
import type { ICrossingTouches } from "./ICrossingTouches";
import { isCrossingBeyond } from "./isCrossingBeyond";
import { measureRimDistance } from "./measureRimDistance";
import { placeOnCrossingEdge } from "./placeOnCrossingEdge";
import type { prepareCrossingWalk } from "./prepareCrossingWalk";

/**
 * Judge the cuts of a surface where the errors of the pair can change how often an edge changes
 * the side of the other surface.
 *
 * Every state that the errors allow is bounded at once. A vertex on the surface belongs to one
 * side or to the other one, and in both cases it joins its neighbours of that side alone. An edge
 * at a rim may join its ends or not. So the regions of any state lie between two divisions: the
 * finest one, in which only edges that are never crossed join, and the coarsest one, in which
 * every edge joins that may.
 *
 * - The pair is beyond for sure where two regions of the finest division lie side by side, stay
 *   apart in the coarsest one and both reach farther than any place admits.
 * - It is within for sure where in each piece at most one region of the finest division reaches
 *   beyond the least that any place admits, and no slit does. A crossing that only the errors make
 *   lies no deeper than they are.
 *
 * @returns Whether a cut parts the surface and whether it lies beyond, each `null` where the
 *   errors decide. Null as a whole when the budget ends.
 */
export function judgeUnsteadySides(
  { mover, holder, crossed, labels, heldLabels, swapped, law, record, budget }: ICrossingDirection,
  { touching, passing }: ICrossingTouches,
  walk: ReturnType<typeof prepareCrossingWalk>,
): { readonly parted: boolean | null; readonly beyond: boolean | null } | null {
  const { positions, edges, starts, neighbours, links, pieces, pieceOf }: typeof mover = mover;

  function sharesOf(edge: number): readonly number[] {
    return crossed.get(edge)?.shares ?? [];
  }
  /** Whether both ends of an edge lie on different sides as the surfaces stand. */
  function isTurned(edge: number): boolean {
    const held: ICrossedEdge | undefined = crossed.get(edge);
    return held !== undefined && held.turns !== 0;
  }
  /** Whether a cut of an edge may count. */
  function mayCount(edge: number): boolean {
    if (law.counts === null || heldLabels !== null) return true;
    for (let end: number = 0; end < 2; ++end) {
      const own: number | null = labels === null ? null : labels[edges[2 * edge + end]!]!;
      if (swapped ? law.counts(null, own) : law.counts(own, null)) return true;
    }
    return false;
  }

  const asked: Set<number> = new Set([...crossed.keys(), ...passing].filter(mayCount));
  for (const vertex of touching)
    for (let at: number = starts[vertex]!; at < starts[vertex + 1]!; ++at)
      if (mayCount(links[at]!)) asked.add(links[at]!);
  if (asked.size === 0) return { parted: false, beyond: false };

  /** Up to this distance a vertex lies within what every place admits. */
  const enough: number = Math.max(
    0,
    lowerSum(lowerSum(law.least, record.tolerance), -record.error),
  );
  /** Whether a vertex may lie beyond, and whether it does whatever it admits. */
  function ask(vertex: number): { readonly may: boolean; readonly does: boolean } | null {
    if (--budget.left < 0) return null;
    const { distance: depth, error } = holder.nearest(
      positions.subarray(3 * vertex, 3 * vertex + 3),
      { enough },
    )!;
    return {
      may: isCrossingBeyond(record, { depth, error, allowed: law.least }) !== false,
      does: isCrossingBeyond(record, { depth, error, allowed: law.most }) === true,
    };
  }

  // The regions of the finest division. A vertex on the surface stands for itself.
  const regionOf: Map<number, number> = new Map();
  const regions: number[][] = [];
  const pieceOfRegion: number[] = [];
  const involved: Set<number> = new Set();
  for (const edge of asked) involved.add(pieceOf[edges[2 * edge]!]!);
  for (const piece of involved)
    for (const seed of pieces[piece]!) {
      if (touching.has(seed) || regionOf.has(seed)) continue;
      const members: number[] = [seed];
      regionOf.set(seed, regions.length);
      for (let i: number = 0; i < members.length; ++i)
        for (let at: number = starts[members[i]!]!; at < starts[members[i]! + 1]!; ++at) {
          const vertex: number = neighbours[at]!;
          const edge: number = links[at]!;
          if (touching.has(vertex) || regionOf.has(vertex)) continue;
          if (isTurned(edge) || passing.has(edge)) continue;
          regionOf.set(vertex, regions.length);
          members.push(vertex);
        }
      regions.push(members);
      pieceOfRegion.push(piece);
    }

  // The coarsest division. A vertex on the surface has a second node for its other side.
  const joined: Map<number, number> = new Map();
  function rootOf(node: number): number {
    let root: number = node;
    for (let next = joined.get(root); next !== undefined; next = joined.get(root)) root = next;
    for (let at: number = node; at !== root; ) {
      const next: number = joined.get(at)!;
      joined.set(at, root);
      at = next;
    }
    return root;
  }
  function join(one: number, other: number): void {
    const [a, b]: readonly number[] = [rootOf(one), rootOf(other)];
    if (a !== b) joined.set(a!, b!);
  }
  for (const piece of involved)
    for (const low of pieces[piece]!)
      for (let at: number = starts[low]!; at < starts[low + 1]!; ++at) {
        const high: number = neighbours[at]!;
        if (high < low) continue;
        const edge: number = links[at]!;
        const [lowTouches, highTouches]: readonly boolean[] = [
          touching.has(low), touching.has(high),
        ];
        if (!isTurned(edge) || passing.has(edge)) {
          join(2 * low, 2 * high);
          if (lowTouches && highTouches) join(2 * low + 1, 2 * high + 1);
        }
        if (isTurned(edge) || passing.has(edge)) {
          if (highTouches) join(2 * low, 2 * high + 1);
          if (lowTouches) join(2 * low + 1, 2 * high);
        }
        if (passing.has(edge)) {
          if (highTouches) join(2 * high, 2 * high + 1);
          if (lowTouches) join(2 * low, 2 * low + 1);
        }
      }

  // Two regions that a cut divides in every state.
  const divided: (readonly [number, number])[] = [];
  function divide(one: number, other: number): void {
    if (rootOf(2 * one) !== rootOf(2 * other))
      divided.push([regionOf.get(one)!, regionOf.get(other)!]);
  }
  for (const edge of crossed.keys()) {
    const [low, high]: readonly number[] = [edges[2 * edge]!, edges[2 * edge + 1]!];
    if (passing.has(edge) || !isTurned(edge)) continue;
    if (regionOf.has(low!) && regionOf.has(high!)) divide(low!, high!);
  }
  for (const vertex of touching) {
    const sides: readonly [Map<number, number>, Map<number, number>] = [new Map(), new Map()];
    for (let at: number = starts[vertex]!; at < starts[vertex + 1]!; ++at) {
      const region: number | undefined = regionOf.get(neighbours[at]!);
      if (region === undefined || passing.has(links[at]!)) continue;
      sides[isTurned(links[at]!) ? 1 : 0].set(region, neighbours[at]!);
    }
    for (const one of sides[0].values()) for (const other of sides[1].values()) divide(one, other);
  }

  const reaches: { may: boolean; does: boolean }[] = [];
  for (const region of regions) {
    const reach = { may: false, does: false };
    for (const vertex of region) {
      const answer = ask(vertex);
      if (answer === null) return null;
      reach.may ||= answer.may;
      reach.does ||= answer.does;
      if (reach.does) break;
    }
    reaches.push(reach);
  }
  // A cut that is not asked for may be the only one that is sure.
  const isAsked: boolean = law.counts === null;
  if (isAsked && divided.some(([one, other]) => reaches[one]!.does && reaches[other]!.does))
    return { parted: true, beyond: true };
  const parted: boolean | null =
    isAsked && divided.length !== 0
      ? true
      : touching.size === 0 && regions.length === involved.size
        ? false
        : null;

  const deep: Set<number> = new Set();
  for (let region: number = 0; region < regions.length; ++region) {
    if (!reaches[region]!.may) continue;
    const piece: number = pieceOfRegion[region]!;
    if (deep.has(piece)) return { parted, beyond: null };
    deep.add(piece);
  }
  /** Whether no reading of an edge as a slit lies beyond, or `null` when the budget ends. */
  function isSlitWithin(edge: number): boolean | null {
    const shares: readonly number[] = sharesOf(edge);
    const length: number = walk.lengthOf(edge);
    const [low, high]: readonly boolean[] = [
      touching.has(edges[2 * edge]!), touching.has(edges[2 * edge + 1]!),
    ];
    // A crossing at an end that touches is the one that this end makes.
    const others: number = shares.filter(
      (share: number): boolean =>
        !(low && share * length <= walk.finest) && !(high && (1 - share) * length <= walk.finest),
    ).length;
    const most: number = others + Number(low) + Number(high) + (passing.has(edge) ? 2 : 0);
    let isDeep: boolean = others !== 0 && !low && !high;
    for (let end: number = 0; end < 2 && isDeep; ++end) {
      const answer = ask(edges[2 * edge + end]!);
      if (answer === null) return null;
      isDeep = answer.may;
    }
    if (most < 2 && !isDeep) return true;
    const from: number | null = walk.keepOff(edge, 0, 1);
    if (from === null) return null;
    const to: number | null = walk.keepOff(edge, 1, from);
    if (to === null) return null;
    if (most > 1) {
      const shallow: boolean | null = walk.isShallow(edge, from, to);
      if (shallow !== true) return shallow;
    }
    if (!isDeep) return true;
    // Both ends lie deep, so a rim has to be near each place at which the edge goes through.
    for (const share of shares) {
      if (--budget.left < 0) return null;
      const { distance: depth, error } = measureRimDistance(
        holder,
        placeOnCrossingEdge(mover, edge, share),
      );
      const play: number = upperProduct(
        Math.max(upperSum(share, -from), upperSum(to, -share)),
        length,
      );
      if (
        isCrossingBeyond(record, { depth, error: upperSum(error, play), allowed: law.least }) !==
        false
      )
        return false;
    }
    return true;
  }
  for (const edge of asked) {
    const within: boolean | null = isSlitWithin(edge);
    if (within === null) return null;
    if (!within) return { parted, beyond: null };
  }
  return { parted, beyond: false };
}
