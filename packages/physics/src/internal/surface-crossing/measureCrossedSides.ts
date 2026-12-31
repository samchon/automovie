import {
  AutoMovieGeometryMath,
  type AutoMovieGeometryMeshInspectionOperations,
} from "@automovie/geometry";

import { lowerSum } from "../clearance/lowerSum";
import { upperHalf } from "../clearance/upperHalf";
import { upperProduct } from "../clearance/upperProduct";
import { upperSum } from "../clearance/upperSum";
import type { ICrossingDepth } from "./ICrossingDepth";
import type { ICrossingDirection } from "./ICrossingDirection";
import type { ICrossingLaw } from "./ICrossingLaw";
import type { ICrossingReading } from "./ICrossingReading";
import type { ICrossingSide } from "./ICrossingSide";
import { describeCrossingPlace } from "./describeCrossingPlace";
import { findStrictestPlace } from "./findStrictestPlace";
import { isCrossingBeyond } from "./isCrossingBeyond";
import { measureRimDistance } from "./measureRimDistance";
import { placeOnCrossingEdge } from "./placeOnCrossingEdge";
import type { prepareCrossingWalk } from "./prepareCrossingWalk";
import { readCrossingLabel } from "./readCrossingLabel";

/**
 * Measure how far the smaller side of each cut of a surface goes beyond the other surface, which
 * needs no inside.
 *
 * Where a cut parts the surface, the two regions along it are its sides, and the one that
 * reaches less far is beyond. An edge whose ends still hang together around the end of the cut
 * is only slit. It is free again where its nearer end is through or a rim of the other surface has
 * passed the place of the cut, so the lesser of these ways counts. An edge that comes back to its
 * side is beyond with the way between, measured in the middle.
 *
 * Errors move the place at which an edge goes through, by much where it runs at a small angle. So
 * the stretch that holds this place for sure is looked up, and what it adds to a depth is
 * charged. Places that may be equally far count with the least and the most that they admit.
 *
 * @param walk Questions about the edges of the same direction.
 * @param steady Whether no error changes how often an edge changes the side. The caller sets the
 *   verdict aside where it is not so, and only the told places count.
 * @returns What the cuts tell, or null when the budget ends.
 */
export function measureCrossedSides(
  direction: ICrossingDirection,
  walk: ReturnType<typeof prepareCrossingWalk>,
  steady: boolean,
): ICrossingReading | null {
  const { mover, holder, crossed, regions, law, record, budget }: ICrossingDirection = direction;
  const { labels, heldLabels }: ICrossingDirection = direction;
  const { positions, edges, regionOf }: typeof mover = mover;
  /** A side counts with the place of its cut, so its own place is not asked. */
  const everywhere: ICrossingDirection = { ...direction, law: { ...law, counts: null } };

  function measure(
    point: readonly [number, number, number],
    vertex: number,
    enough: number,
  ): IMeasured | null {
    if (--budget.left < 0) return null;
    const near = holder.nearest(point, { enough })!;
    const own: number | null = labels === null ? null : labels[vertex]!;
    const held: number | null = readCrossingLabel(direction, near);
    return { place: describeCrossingPlace(direction, near, point, own, held), near, own };
  }
  /** Whether one place is farther than another one whatever the errors are. */
  function isFarther(one: ICrossingDepth, other: ICrossingDepth): boolean {
    const unsure: number = upperSum(
      upperSum(one.error, other.error),
      upperSum(record.error, record.error),
    );
    return lowerSum(one.depth, -other.depth) > unsure;
  }
  /**
   * State the side of which one of these places is the farthest, the first one as measured. Near
   * the border of a region of the other surface the stricter allowance counts.
   */
  function state(places: readonly IMeasured[], error: number): ICrossingSide | null {
    let side: ICrossingSide | null = null;
    for (const { place, near, own } of places) {
      let admitted: ICrossingDepth = place;
      if (heldLabels !== null && place.allowed > law.least) {
        const found: ICrossingDepth | null = findStrictestPlace(
          everywhere, place.point, near, own, record.tolerance,
        );
        if (budget.left < 0) return null;
        admitted = found ?? place;
      }
      const here: ICrossingDepth = { ...admitted, error };
      side =
        side === null
          ? { place: here, strictest: here, loosest: here }
          : {
              place: side.place,
              strictest: here.allowed < side.strictest.allowed ? here : side.strictest,
              loosest: here.allowed > side.loosest.allowed ? here : side.loosest,
            };
    }
    return side;
  }
  /**
   * The vertex farthest from the holder.
   *
   * @param than A place. The search ends at a vertex that is farther than it for sure.
   * @returns The side, and whether every vertex was looked at.
   */
  function reach(
    vertices: ArrayLike<number>,
    than: ICrossingDepth | null,
  ): { readonly side: ICrossingSide; readonly whole: boolean } | null {
    let farthest: IMeasured | null = null;
    /** A greatest depth is as unsure as the least sure one that was compared for it. */
    let error: number = 0;
    let whole: boolean = true;
    const places: IMeasured[] = [];
    for (let i: number = 0; i < vertices.length; ++i) {
      const at: number = 3 * vertices[i]!;
      // Only where the allowances differ does it matter which of two equal depths counts.
      const place: IMeasured | null = measure(
        [positions[at]!, positions[at + 1]!, positions[at + 2]!],
        vertices[i]!,
        law.even ? (farthest?.place.depth ?? -1) : -1,
      );
      if (place === null) return null;
      error = Math.max(error, place.place.error);
      if (!law.even) places.push(place);
      if (farthest === null || place.place.depth > farthest.place.depth) farthest = place;
      if (than !== null && isFarther(farthest.place, than)) {
        whole = false;
        break;
      }
    }
    const told: IMeasured = farthest!;
    const side: ICrossingSide | null = state(
      whole
        ? [told, ...places.filter((one) => one !== told && !isFarther(told.place, one.place))]
        : [told],
      error,
    );
    return side === null ? null : { side, whole };
  }
  /** The nearer of two sides, or the first one on a tie. Where errors decide, both may count. */
  function pickNearer(one: ICrossingSide, other: ICrossingSide): ICrossingSide {
    if (isFarther(other.place, one.place)) return one;
    if (isFarther(one.place, other.place)) return other;
    const error: number = Math.max(one.place.error, other.place.error);
    const { place }: ICrossingSide = one.place.depth <= other.place.depth ? one : other;
    return {
      place: { ...place, error },
      strictest:
        one.strictest.allowed <= other.strictest.allowed ? one.strictest : other.strictest,
      loosest: one.loosest.allowed >= other.loosest.allowed ? one.loosest : other.loosest,
    };
  }
  function judge({ strictest, loosest }: ICrossingSide): boolean | null {
    const beyond: boolean | null = isCrossingBeyond(record, strictest);
    return beyond === isCrossingBeyond(record, loosest) ? beyond : null;
  }
  /**
   * Whether an edge is cut at a place that counts. A side counts with the cut that bounds it. A
   * place that the errors can move between a label that is asked and one that is not is unsure.
   */
  function counts(edge: number, shares: readonly number[]): "yes" | "no" | "unsure" | null {
    const asks: ICrossingLaw["counts"] = law.counts;
    if (asks === null) return "yes";
    /** Admits nothing where the label is asked, or where it is not, and else one metre. */
    function sort(asked: boolean): ICrossingDirection {
      return {
        ...direction,
        law: {
          least: 0,
          most: 1,
          even: false,
          allow: (first, second): number => (asks!(first, second) === asked ? 0 : 1),
          counts: null,
        },
      };
    }
    const found: ICrossingStretches | null = encloseCrossings(edge, shares);
    if (found === null) return null;
    let sure: boolean = true;
    for (const share of shares) {
      const [from, to]: readonly [number, number] = found.zones.find(
        ([low, high]): boolean => low <= share && share <= high,
      )!;
      const point: [number, number, number] = placeOnCrossingEdge(mover, edge, share);
      if (--budget.left < 0) return null;
      const near = holder.nearest(point)!;
      const play: number = upperSum(
        record.error,
        upperProduct(Math.max(upperSum(share, -from), upperSum(to, -share)), walk.lengthOf(edge)),
      );
      let isAsked: boolean = false;
      let isLeft: boolean = false;
      for (let end: number = 0; end < 2; ++end) {
        if (end === 0 ? from > 0.5 : to <= 0.5) continue;
        const own: number | null = labels === null ? null : labels[edges[2 * edge + end]!]!;
        const asked = findStrictestPlace(sort(true), point, near, own, play);
        const left = findStrictestPlace(sort(false), point, near, own, play);
        if (budget.left < 0) return null;
        isAsked ||= asked!.allowed === 0;
        isLeft ||= left!.allowed === 0;
      }
      if (isAsked && !isLeft) return "yes";
      if (isAsked) sure = false;
    }
    return sure ? "no" : "unsure";
  }
  /**
   * The stretches of an edge that hold its crossings for sure, and the middle between each two
   * that follow each other. Crossings between which the edge does not come off share one stretch.
   */
  function encloseCrossings(edge: number, shares: readonly number[]): ICrossingStretches | null {
    const middles: number[] = [];
    const zones: [number, number][] = [];
    let low: number | null = steady ? walk.keepOff(edge, 0, shares[0]!) : shares[0]!;
    if (low === null) return null;
    for (let i: number = 0; i + 1 < shares.length; ++i) {
      const middle: number = AutoMovieGeometryMath.midpoint(shares[i]!, shares[i + 1]!);
      const back: number | null = steady ? walk.keepOff(edge, middle, shares[i]!) : shares[i]!;
      if (back === null) return null;
      const on: number | null = steady
        ? walk.keepOff(edge, middle, shares[i + 1]!)
        : shares[i + 1]!;
      if (on === null) return null;
      if (back === middle || on === middle) continue;
      zones.push([low, back]);
      middles.push(middle);
      low = on;
    }
    const last: number = shares[shares.length - 1]!;
    const high: number | null = steady ? walk.keepOff(edge, 1, last) : last;
    if (high === null) return null;
    zones.push([low, high]);
    return { zones, middles };
  }

  const sides: ICrossingSide[] = [];
  const slits: ICrossingSide[] = [];
  /** Whether a stretch that holds several crossings may lie beyond. */
  let vague: boolean = false;

  /** Note the way between the crossings of an edge that comes back to its side. */
  function slitBetween(edge: number, shares: readonly number[]): boolean {
    const found: ICrossingStretches | null = encloseCrossings(edge, shares);
    if (found === null) return false;
    const { zones, middles }: ICrossingStretches = found;
    for (const [from, to] of zones) {
      const shallow: boolean | null = walk.isShallow(edge, from, to);
      if (shallow === null) return false;
      vague ||= !shallow;
    }
    for (let i: number = 0; i < middles.length; ++i) {
      const middle: number = middles[i]!;
      const measured: IMeasured | null = measure(
        placeOnCrossingEdge(mover, edge, middle),
        edges[2 * edge + (middle <= 0.5 ? 0 : 1)]!,
        -1,
      );
      if (measured === null) return false;
      const [from, back]: readonly number[] = zones[i]!;
      const [on, to]: readonly number[] = zones[i + 1]!;
      // Each end of the way lies in its stretch, so its middle moves by half of both at most.
      const play: number = upperHalf(
        upperSum(upperSum(back!, -from!), upperSum(to!, -on!)),
      );
      const plain: number = measured.place.error;
      let side: ICrossingSide | null = state(
        [measured],
        upperSum(plain, upperProduct(play, walk.lengthOf(edge))),
      );
      if (side === null) return false;
      if (judge(side) === null) {
        const shallow: boolean | null = walk.isShallow(edge, from!, to!);
        if (shallow === null) return false;
        if (shallow) side = state([measured], plain);
        if (side === null) return false;
      }
      slits.push(side);
    }
    return true;
  }
  /** Note the least way that frees an edge which goes through and hangs together. */
  function slitThrough(edge: number, shares: readonly number[]): boolean {
    const low = reach([edges[2 * edge]!], null);
    if (low === null) return false;
    const high = reach([edges[2 * edge + 1]!], null);
    if (high === null) return false;
    let slit: ICrossingSide = pickNearer(low.side, high.side);
    if (holder.rims.length !== 0 && judge(slit) !== false) {
      const found: ICrossingStretches | null = encloseCrossings(edge, shares);
      if (found === null) return false;
      const from: number = found.zones[0]![0];
      const to: number = found.zones[found.zones.length - 1]![1];
      // The rim has to pass the last one of the places at which the edge goes through.
      let rim: ICrossingDepth | null = null;
      let error: number = 0;
      for (const share of shares) {
        const point: [number, number, number] = placeOnCrossingEdge(mover, edge, share);
        const vertex: number = edges[2 * edge + (share <= 0.5 ? 0 : 1)]!;
        if (--budget.left < 0) return false;
        const way = measureRimDistance(holder, point);
        const measured: IMeasured | null = measure(point, vertex, -1);
        if (measured === null) return false;
        const admitted: ICrossingSide | null = state([measured], 0);
        if (admitted === null) return false;
        const play: number = Math.max(upperSum(share, -from), upperSum(to, -share));
        error = Math.max(error, upperSum(way.error, upperProduct(play, walk.lengthOf(edge))));
        if (rim === null || way.distance > rim.depth)
          rim = { ...admitted.place, depth: way.distance };
      }
      const place: ICrossingDepth = { ...rim!, error };
      slit = pickNearer(slit, { place, strictest: place, loosest: place });
    }
    slits.push(slit);
    return true;
  }

  const whole: Map<number, ICrossingSide> = new Map();
  const regionKey = AutoMovieGeometryMath.createMeshEdgeKey(regions.length);
  /** Whether each side that is measured counts for sure. */
  const done: Map<number | string, boolean> = new Map();
  const rest: number[] = [];
  /** Whether the errors decide which cuts count. */
  let doubtful: boolean = false;
  for (const [edge, { shares, turns }] of crossed) {
    const low: number = regionOf[edges[2 * edge]!]!;
    const high: number = regionOf[edges[2 * edge + 1]!]!;
    if (turns === 0 || low === high) {
      rest.push(edge);
      continue;
    }
    const pair: [number, number] = [low, high];
    pair.sort((a: number, b: number): number => regions[a]!.length - regions[b]!.length || a - b);
    const [few, many]: [number, number] = pair;
    const key = regionKey(few, many);
    if (done.get(key) === true) continue;
    const included = counts(edge, shares);
    if (included === null) return null;
    if (included === "no") continue;
    const isKnown: boolean = done.has(key);
    done.set(key, included === "yes");
    if (isKnown) continue;
    let small: ICrossingSide | undefined = whole.get(few);
    if (small === undefined) {
      const found = reach(regions[few]!, null);
      if (found === null) return null;
      small = found.side;
      whole.set(few, small);
    }
    let large: ICrossingSide | undefined = whole.get(many);
    if (large === undefined) {
      const found = reach(regions[many]!, small.place);
      if (found === null) return null;
      large = found.side;
      if (found.whole) whole.set(many, large);
    }
    sides.push(pickNearer(small, large));
  }
  const parted: boolean = sides.length !== 0;
  for (const isSure of done.values()) doubtful ||= !isSure;
  if (!parted)
    for (const edge of rest) {
      const { shares, turns } = crossed.get(edge)!;
      const included = counts(edge, shares);
      if (included === null) return null;
      if (included === "no") continue;
      doubtful ||= included === "unsure";
      if (!(turns === 0 ? slitBetween(edge, shares) : slitThrough(edge, shares))) return null;
    }

  const told: readonly ICrossingSide[] = (parted ? sides : slits).sort(
    (a: ICrossingSide, b: ICrossingSide): number => b.place.depth - a.place.depth,
  );
  let beyond: boolean | null = vague ? null : false;
  let low: number = 0;
  let high: number = vague ? Infinity : 0;
  for (const side of told) {
    const verdict: boolean | null = judge(side);
    if (verdict === true) beyond = true;
    else if (verdict === null && beyond === false) beyond = null;
    const unsure: number = upperSum(side.place.error, record.error);
    low = Math.max(low, lowerSum(side.place.depth, -unsure));
    high = Math.max(high, upperSum(side.place.depth, unsure));
  }
  return {
    closed: mover.closed,
    parted,
    settled: steady && !doubtful,
    steady: steady && !doubtful,
    places: told.map(({ place }: ICrossingSide): ICrossingDepth => place),
    // Another choice of the cuts that count can tell another side.
    beyond: doubtful ? null : beyond,
    low: doubtful ? 0 : low,
    high: doubtful ? Infinity : high,
  };
}

/** A place with the search that found it and the label of the measured surface there. */
interface IMeasured {
  readonly place: ICrossingDepth;
  readonly near: AutoMovieGeometryMeshInspectionOperations.INearestSurfacePoint;
  readonly own: number | null;
}

/** Where the crossings of one edge lie for sure. */
interface ICrossingStretches {
  /** The least and the greatest share of each stretch, in rising order. */
  readonly zones: readonly (readonly [number, number])[];

  /** The middle between each stretch and the next one. */
  readonly middles: readonly number[];
}
