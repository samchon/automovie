import type {
  AutoMovieStagingFindingKind,
  IAutoMovieCompilerRegistry,
  IAutoMovieRigSolid,
} from "@automovie/interface";

import { AutoMoviePhysicsClearancePreparing } from "../../services/AutoMoviePhysicsClearancePreparing";
import type { AutoMoviePhysicsClearanceProof } from "../../services/AutoMoviePhysicsClearanceProof";
import type { IChangingShapes } from "./IChangingShapes";
import type { IClearancePair } from "./IClearancePair";
import type { IClearancePart } from "./IClearancePart";
import type { IClearancePose } from "./IClearancePose";
import type { IResolvedLink } from "./IResolvedLink";
import type { IRoundForm } from "./IRoundForm";
import { boundPartTravel } from "./boundPartTravel";
import { clearanceFault } from "./clearanceFault";
import { prepareClearancePart } from "./prepareClearancePart";
import { proofFault } from "./proofFault";
import { upperSum } from "./upperSum";

interface IResolvedPair {
  readonly pair: IClearancePair;
  readonly fault: string | null;
}

const MAX_RESOLVED_PAIRS_PER_PAIR: number = 256;

interface IPreparedEntry {
  readonly base: Omit<IClearancePart, "link" | "spins">;
  readonly solids: readonly IAutoMovieRigSolid[];
  readonly fault: string | null;
  readonly errors: readonly IAutoMovieCompilerRegistry.IRelative<AutoMovieStagingFindingKind>[];
}

/**
 * Prepare a request-scoped cache for time- or parameter-varying link solids.
 *
 * Each distinct immutable `readonly IAutoMovieRigSolid[]` returned by `shapes.solids` is
 * prepared at most once per proof, and each `(link, pose)` queries `shapes.solids` at most once.
 * Dynamic preparation faults, empty links, `clearanceFault` and `proofFault` are preserved on
 * the pair without silently returning clear.
 */
export function prepareChangingShapes(
  links: readonly AutoMoviePhysicsClearancePreparing.ILink[],
  shapes: AutoMoviePhysicsClearanceProof.IShapes,
  slack: number,
  onError: (
    error: IAutoMovieCompilerRegistry.IRelative<AutoMovieStagingFindingKind>,
  ) => void,
  domain?: readonly AutoMoviePhysicsClearanceProof.IRange[],
): IChangingShapes {
  let prepareLinks: ReturnType<typeof AutoMoviePhysicsClearancePreparing.prepareSelections> | undefined;
  let bySolids: Map<readonly IAutoMovieRigSolid[], IPreparedEntry> | undefined;
  let byLinkPart: Map<number, Map<readonly IAutoMovieRigSolid[], IResolvedLink>> | undefined;
  const staticLinks: (IResolvedLink | undefined)[] = new Array(links.length);
  const owner = Symbol();
  const forms: Map<number, IRoundForm> = new Map();
  const staticPairCache: Map<IClearancePair, IResolvedPair> = new Map();
  // A common carrier may demand the root shape before either endpoint
  // is placed. Transfer that exact query to the walk, including null.
  let start: Float64Array | undefined;
  let end: Float64Array | undefined;
  let roots: Map<number, IRootShape> | undefined;
  let spans: Map<number, IChange> | undefined;
  let resolvedPairCache: Map<
    IClearancePair,
    { entries: number; byA: Map<IResolvedLink, Map<IResolvedLink, IResolvedPair>> }
  > | undefined;

  function staticLinkOf(link: number, fallback: IClearancePart): IResolvedLink {
    const existing: IResolvedLink | undefined = staticLinks[link];
    if (existing !== undefined && existing.part === fallback) return existing;
    const created: IResolvedLink = {
      part: fallback,
      solids: links[link]!.solids,
      fault: null,
      dynamic: false,
    };
    staticLinks[link] = created;
    return created;
  }

  function staticPairOf(pair: IClearancePair): IResolvedPair {
    let cached: IResolvedPair | undefined = staticPairCache.get(pair);
    if (cached === undefined) {
      cached = {
        pair,
        fault: pair.type === "measured" ? null : computePairFault(
          pair, staticLinkOf(pair.a.link, pair.a), staticLinkOf(pair.b.link, pair.b),
        ),
      };
      staticPairCache.set(pair, cached);
    }
    return cached;
  }

  function resolveLink(
    link: number,
    pose: IClearancePose,
    fallback: IClearancePart,
  ): IResolvedLink {
    // A proof may finish thousands of spans while others are still open.
    // Keep the answers with the placement, never a list of past placements.
    if (pose.resolved?.owner !== owner)
      pose.resolved = { owner, links: new Map() };
    const perPose = pose.resolved.links;
    const cached = perPose.get(link);
    if (cached !== undefined) {
      return cached ?? staticLinkOf(link, fallback);
    }
    const initial = roots?.get(link)?.initial;
    const rawSolids: readonly IAutoMovieRigSolid[] | null =
      initial !== undefined && samePoint(pose.at, start!) ? initial : shapes.solids(link, pose.at);
    if (rawSolids === null || rawSolids === links[link]!.solids) {
      perPose.set(link, null);
      return staticLinkOf(link, fallback);
    }
    let perLink = byLinkPart?.get(link);
    if (perLink === undefined) {
      perLink = new Map();
      (byLinkPart ??= new Map()).set(link, perLink);
    }
    let resolved = perLink.get(rawSolids);
    if (resolved === undefined) {
      let entry = bySolids?.get(rawSolids);
      if (entry === undefined) {
        prepareLinks ??= AutoMoviePhysicsClearancePreparing.prepareSelections();
        const prepared = prepareLinks({
          links: [{ parent: -1, line: links[link]!.line, solids: rawSolids }],
        });
        const prepErrors = prepared.success ? [] : prepared.errors;
        const prepFault: string | null =
          prepared.value.faults[0] ??
          (prepErrors.length > 0
            ? prepErrors.map((e) => e.reason).join(" ")
            : null);
        entry = {
          base: prepareClearancePart(prepared.value, 0, slack, forms),
          solids: prepared.value.links[0]!.solids,
          fault: prepFault,
          errors: prepErrors,
        };
        (bySolids ??= new Map()).set(rawSolids, entry);
      }
      for (const error of entry.errors) {
        const segments =
          error.segments.length >= 2 && error.segments[0] === "links"
            ? ["links", link, ...error.segments.slice(2)]
            : error.segments;
        onError({ ...error, segments });
      }
      resolved = {
        part: { ...entry.base, link, spins: false },
        solids: entry.solids,
        fault: entry.fault,
        dynamic: true,
      };
      perLink.set(rawSolids, resolved);
    }
    perPose.set(link, resolved);
    return resolved;
  }

  function readChange(
    link: number,
    from: Float64Array,
    to: Float64Array,
  ): number {
    // A singleton still needs its actual solids, but no travel envelope.
    if (from === to || (from.length === 1 && from[0] === to[0])) return 0;
    const root: IRootShape | undefined = roots?.get(link);
    if (root && (root.change === 0 || (samePoint(from, start!) && samePoint(to, end!))))
      return root.change;
    if (from.length !== 1) return shapes.change(link, from, to);
    // Split spans reuse both endpoints. Keep only the current scalar
    // interval for each link, never the mutable coordinate arrays.
    const previous: IChange | undefined = spans?.get(link);
    if (previous) {
      if (Object.is(previous.from, from[0]) && Object.is(previous.to, to[0]))
        return previous.change;
      // Independent roots skipped the carrier check. A zero bound first
      // established by the full time span also covers every subdivision.
      if (previous.change === 0 && domain?.length === 1 &&
        Object.is(previous.from, domain[0]!.from) && Object.is(previous.to, domain[0]!.to))
        return 0;
    }
    const delta: number = shapes.change(link, from, to);
    if (previous) {
      previous.from = from[0]!;
      previous.to = to[0]!;
      previous.change = delta;
    } else (spans ??= new Map()).set(link, { from: from[0]!, to: to[0]!, change: delta });
    return delta;
  }

  // A time walk never needs scratch for the orthants of a parameter box.
  let orthFrom: Float64Array | undefined;
  let orthTo: Float64Array | undefined;
  const varyingAxes: number[] = [];
  // Every pair and carrier of a link asks about the same box. Each box has
  // a centre of its own, and the varying axes tell which part of it is meant.
  let boxCentre: Float64Array | undefined;
  const boxChanges: Map<string, number> = new Map();

  /** Bound the change of a link between the centre of a box and any point of the box. */
  function readBoxChange(
    link: number,
    centre: Float64Array,
    from: Float64Array,
    to: Float64Array,
  ): number {
    if (roots?.get(link)?.change === 0) return 0;
    varyingAxes.length = 0;
    for (let k: number = 0; k < from.length; ++k) {
      if (from[k]! < to[k]!) varyingAxes.push(k);
    }
    if (varyingAxes.length === 0) return 0;
    if (boxCentre !== centre) {
      boxCentre = centre;
      boxChanges.clear();
    }
    const key: string = `${link}/${varyingAxes.join()}`;
    let change: number | undefined = boxChanges.get(key);
    if (change === undefined) {
      change = boundBoxChange(link, centre, from, to);
      boxChanges.set(key, change);
    }
    return change;
  }

  function boundBoxChange(
    link: number,
    centre: Float64Array,
    from: Float64Array,
    to: Float64Array,
  ): number {
    const dim: number = from.length;
    const varying: number = varyingAxes.length;
    if (varying > 4) return readChange(link, from, to);
    if (!orthFrom || !orthTo || orthFrom.length !== dim) {
      orthFrom = new Float64Array(dim);
      orthTo = new Float64Array(dim);
    }
    orthFrom.set(from);
    orthTo.set(to);
    // Cover all 2^varying orthants anchored at `centre` so mixed corners are enclosed at half-box width.
    let best: number = 0;
    const totalMasks: number = 1 << varying;
    for (let mask: number = 0; mask < totalMasks; ++mask) {
      for (let j: number = 0; j < varying; ++j) {
        const k: number = varyingAxes[j]!;
        if ((mask & (1 << j)) === 0) {
          orthFrom[k] = from[k]!;
          orthTo[k] = centre[k]!;
        } else {
          orthFrom[k] = centre[k]!;
          orthTo[k] = to[k]!;
        }
      }
      const delta: number = readChange(link, orthFrom, orthTo);
      if (delta < 0) return -1;
      if (delta === Infinity) return Infinity;
      if (delta > best) best = delta;
    }
    return best;
  }

  function computePairFault(
    pair: IClearancePair,
    a: IResolvedLink,
    b: IResolvedLink,
  ): string | null {
    if (pair.type === "measured") return null;
    if (a.fault !== null) return b.fault !== null ? `${a.fault} ${b.fault}` : a.fault;
    if (b.fault !== null) return b.fault;
    if (a.solids.length === 0 || b.solids.length === 0)
      return `Link ${a.solids.length === 0 ? pair.a.link : pair.b.link} has no solid.`;
    let fault: string | null = clearanceFault(pair.type, a.solids, b.solids);
    if (fault === null && pair.type === "apart") {
      fault = proofFault(pair.gap, a.solids, b.solids, slack);
    }
    return fault;
  }

  return {
    isFixedLocal(link: number): boolean {
      if (!domain) return false;
      const known = roots?.get(link);
      if (known) return known.local;
      start ??= Float64Array.from(domain, (range) => range.from);
      end ??= Float64Array.from(domain, (range) => range.to);
      const change: number = samePoint(start, end) ? 0 : shapes.change(link, start, end);
      const initial = change === 0 ? shapes.solids(link, start) : undefined;
      const local: boolean = change === 0 &&
        !(initial ?? links[link]!.solids).some((solid) => solid.kind === "terrain");
      (roots ??= new Map()).set(link, { change, initial, local });
      return local;
    },

    resolvePair(
      pair: IClearancePair,
      pose: IClearancePose,
    ): IResolvedPair {
      if (pair.type === "measured") return staticPairOf(pair);
      const a: IResolvedLink = resolveLink(pair.a.link, pose, pair.a);
      const b: IResolvedLink = resolveLink(pair.b.link, pose, pair.b);
      if (!a.dynamic && !b.dynamic)
        return staticPairOf(pair);
      let perPair = resolvedPairCache?.get(pair);
      if (perPair !== undefined) {
        const hit: IResolvedPair | undefined = perPair.byA.get(a)?.get(b);
        if (hit !== undefined) return hit;
      }
      const fault: string | null = computePairFault(pair, a, b);
      const result: IResolvedPair =
        fault !== null
          ? { pair, fault }
          : a.part === pair.a && b.part === pair.b
            ? staticPairOf(pair)
            : {
                pair: {
                  ...pair,
                  a: a.part,
                  b: b.part,
                  balls: Float64Array.of(
                    a.part.ball[0]!,
                    a.part.ball[1]!,
                    a.part.ball[2]!,
                    a.part.ball[3]!,
                    b.part.ball[0]!,
                    b.part.ball[1]!,
                    b.part.ball[2]!,
                    b.part.ball[3]!,
                  ),
                },
                fault: null,
              };
      if (perPair === undefined) {
        perPair = { entries: 0, byA: new Map() };
        (resolvedPairCache ??= new Map()).set(pair, perPair);
      }
      if (perPair.entries < MAX_RESOLVED_PAIRS_PER_PAIR) {
        let byB = perPair.byA.get(a);
        if (byB === undefined) {
          byB = new Map();
          perPair.byA.set(a, byB);
        }
        byB.set(b, result);
        ++perPair.entries;
      }
      return result;
    },

    travelOf(
      part: IClearancePart,
      common: number,
      from: IClearancePose,
      to: IClearancePose,
      moves: Float64Array,
      scratch: Float64Array,
      turnsCheck?: (link: number, part: IClearancePart, places: Float64Array) => boolean,
    ): number {
      const change: number = readChange(part.link, from.at, to.at);
      if (change < 0) return -1;
      if (change === Infinity) return Infinity;
      const a: IResolvedLink = resolveLink(part.link, from, part);
      const rigid: number = boundPartTravel(
        links,
        a.part,
        common,
        from.places,
        to.places,
        moves,
        scratch,
        turnsCheck,
        a.dynamic || change !== 0 ? change : undefined,
      );
      if (rigid < 0) return -1;
      if (rigid === Infinity) return Infinity;
      const total: number = upperSum(rigid, change);
      return total >= 0 ? total : -1;
    },

    boxTravelOf(
      part: IClearancePart,
      common: number,
      pose: IClearancePose,
      from: Float64Array,
      to: Float64Array,
      moves: Float64Array,
      scratch: Float64Array,
      turnsCheck?: (link: number, part: IClearancePart, places: Float64Array) => boolean,
    ): number {
      // Bound shape change across all 2^varying orthants anchored at pose.at (whole-box fallback for dim > 4).
      const change: number = readBoxChange(part.link, pose.at, from, to);
      if (change < 0) return -1;
      if (change === Infinity) return Infinity;
      const current: IResolvedLink = resolveLink(part.link, pose, part);
      const rigid: number = boundPartTravel(
        links,
        current.part,
        common,
        pose.places,
        pose.places,
        moves,
        scratch,
        turnsCheck,
        current.dynamic || change !== 0 ? change : undefined,
      );
      if (rigid < 0) return -1;
      if (rigid === Infinity) return Infinity;
      const total: number = upperSum(rigid, change);
      return total >= 0 ? total : -1;
    },

    isDynamic(
      pair: IClearancePair,
      from: IClearancePose,
      to: IClearancePose,
    ): boolean {
      if (pair.type === "measured") return false;
      if (
        readChange(pair.a.link, from.at, to.at) !== 0 ||
        readChange(pair.b.link, from.at, to.at) !== 0
      )
        return true;
      return (
        resolveLink(pair.a.link, from, pair.a).dynamic ||
        resolveLink(pair.b.link, from, pair.b).dynamic ||
        resolveLink(pair.a.link, to, pair.a).dynamic ||
        resolveLink(pair.b.link, to, pair.b).dynamic
      );
    },

    isDynamicInBox(
      pair: IClearancePair,
      pose: IClearancePose,
      from: Float64Array,
      to: Float64Array,
    ): boolean {
      if (pair.type === "measured") return false;
      // A shape that never leaves the one at the centre is constant over the box.
      if (
        readBoxChange(pair.a.link, pose.at, from, to) !== 0 ||
        readBoxChange(pair.b.link, pose.at, from, to) !== 0
      )
        return true;
      return (
        resolveLink(pair.a.link, pose, pair.a).dynamic ||
        resolveLink(pair.b.link, pose, pair.b).dynamic
      );
    },
  };
}

interface IRootShape {
  readonly change: number;
  readonly initial: readonly IAutoMovieRigSolid[] | null | undefined;
  readonly local: boolean;
}

interface IChange {
  from: number;
  to: number;
  change: number;
}

function samePoint(point: Float64Array, expected: Float64Array): boolean {
  if (point.length !== expected.length) return false;
  for (let i = 0; i < expected.length; ++i)
    if (!Object.is(point[i], expected[i])) return false;
  return true;
}
