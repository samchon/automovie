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
import { boundPartTravel } from "./boundPartTravel";
import { clearanceFault } from "./clearanceFault";
import { prepareClearancePart } from "./prepareClearancePart";
import { proofFault } from "./proofFault";
import { upperSum } from "./upperSum";

interface IResolvedLink {
  readonly part: IClearancePart;
  readonly solids: readonly IAutoMovieRigSolid[];
  readonly fault: string | null;
  readonly dynamic: boolean;
}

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
): IChangingShapes {
  const prepareLinks = AutoMoviePhysicsClearancePreparing.prepareSelections();
  const bySolids: Map<readonly IAutoMovieRigSolid[], IPreparedEntry> = new Map();
  const byLinkPart: Map<number, Map<readonly IAutoMovieRigSolid[], IResolvedLink>> =
    new Map();
  const poseCache: Map<IClearancePose, Map<number, IResolvedLink | null>> = new Map();
  const pairFaultCache: Map<string, string | null> = new Map();
  const solidsIds: Map<readonly IAutoMovieRigSolid[], number> = new Map();
  let nextSolidsId: number = 1;

  function idOfSolids(solids: readonly IAutoMovieRigSolid[]): number {
    let id = solidsIds.get(solids);
    if (id === undefined) {
      id = nextSolidsId++;
      solidsIds.set(solids, id);
    }
    return id;
  }

  function resolveLink(
    link: number,
    pose: IClearancePose,
    fallback: IClearancePart,
  ): IResolvedLink {
    let perPose = poseCache.get(pose);
    if (perPose === undefined) {
      perPose = new Map();
      poseCache.set(pose, perPose);
    }
    const cached = perPose.get(link);
    if (cached !== undefined) {
      return cached ?? {
        part: fallback,
        solids: links[link]!.solids,
        fault: null,
        dynamic: false,
      };
    }
    const rawSolids: readonly IAutoMovieRigSolid[] | null = shapes.solids(
      link,
      pose.at,
    );
    if (rawSolids === null) {
      perPose.set(link, null);
      return {
        part: fallback,
        solids: links[link]!.solids,
        fault: null,
        dynamic: false,
      };
    }
    let perLink = byLinkPart.get(link);
    if (perLink === undefined) {
      perLink = new Map();
      byLinkPart.set(link, perLink);
    }
    let resolved = perLink.get(rawSolids);
    if (resolved === undefined) {
      let entry = bySolids.get(rawSolids);
      if (entry === undefined) {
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
          base: prepareClearancePart(prepared.value, 0, slack),
          solids: prepared.value.links[0]!.solids,
          fault: prepFault,
          errors: prepErrors,
        };
        bySolids.set(rawSolids, entry);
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
    const delta: number = shapes.change(link, from, to);
    if (delta >= 0) return delta;
    return -1;
  }

  let orthFrom: Float64Array = new Float64Array(0);
  let orthTo: Float64Array = new Float64Array(0);
  const varyingAxes: number[] = [];

  function readBoxChange(
    link: number,
    centre: Float64Array,
    from: Float64Array,
    to: Float64Array,
  ): number {
    const dim: number = from.length;
    varyingAxes.length = 0;
    for (let k: number = 0; k < dim; ++k) {
      if (from[k]! < to[k]!) varyingAxes.push(k);
    }
    const varying: number = varyingAxes.length;
    if (varying === 0 || varying > 4) return readChange(link, from, to);
    if (orthFrom.length !== dim) {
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

  function growBall(ball: Float64Array, pad: number): Float64Array {
    return Float64Array.of(
      ball[0]!,
      ball[1]!,
      ball[2]!,
      upperSum(ball[3]!, pad),
    );
  }

  function pairFaultOf(
    pair: IClearancePair,
    a: IResolvedLink,
    b: IResolvedLink,
  ): string | null {
    if (pair.type === "measured") return null;
    const prepFaults: readonly string[] = [a.fault, b.fault].filter(
      (reason): reason is string => reason !== null,
    );
    if (prepFaults.length > 0) return prepFaults.join(" ");
    if (a.solids.length === 0 || b.solids.length === 0)
      return `Link ${a.solids.length === 0 ? pair.a.link : pair.b.link} has no solid.`;
    if (!a.dynamic && !b.dynamic) return null;
    const key: string = `${pair.number}:${idOfSolids(a.solids)}:${idOfSolids(b.solids)}`;
    const cached = pairFaultCache.get(key);
    if (cached !== undefined) return cached;
    let fault: string | null = clearanceFault(pair.type, a.solids, b.solids);
    if (fault === null && pair.type === "apart") {
      fault = proofFault(
        { type: pair.type, a: pair.a.link, b: pair.b.link, gap: pair.gap },
        a.part,
        b.part,
        slack,
      );
    }
    pairFaultCache.set(key, fault);
    return fault;
  }

  return {
    resolvePair(
      pair: IClearancePair,
      pose: IClearancePose,
    ): { readonly pair: IClearancePair; readonly fault: string | null } {
      if (pair.type === "measured") return { pair, fault: null };
      const a: IResolvedLink = resolveLink(pair.a.link, pose, pair.a);
      const b: IResolvedLink = resolveLink(pair.b.link, pose, pair.b);
      const fault: string | null = pairFaultOf(pair, a, b);
      if (fault !== null) return { pair, fault };
      if (a.part === pair.a && b.part === pair.b) return { pair, fault: null };
      return {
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
      const activePart: IClearancePart =
        !a.dynamic && change === 0
          ? part
          : {
              ...a.part,
              ball: change === 0 ? a.part.ball : growBall(a.part.ball, change),
              axes: null,
              spins: false,
            };
      const rigid: number = boundPartTravel(
        links,
        activePart,
        common,
        from.places,
        to.places,
        moves,
        scratch,
        turnsCheck,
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
      const activePart: IClearancePart =
        !current.dynamic && change === 0
          ? part
          : {
              ...current.part,
              ball: change === 0 ? current.part.ball : growBall(current.part.ball, change),
              axes: null,
              spins: false,
            };
      const rigid: number = boundPartTravel(
        links,
        activePart,
        common,
        pose.places,
        pose.places,
        moves,
        scratch,
        turnsCheck,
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
      if (
        readChange(pair.a.link, from, to) !== 0 ||
        readChange(pair.b.link, from, to) !== 0
      )
        return true;
      return (
        resolveLink(pair.a.link, pose, pair.a).dynamic ||
        resolveLink(pair.b.link, pose, pair.b).dynamic
      );
    },
  };
}
