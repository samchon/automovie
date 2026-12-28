import type { IAutoMovieRigSolid } from "@automovie/interface";

import { AutoMoviePhysicsClearancePreparing } from "../../services/AutoMoviePhysicsClearancePreparing";
import type { AutoMoviePhysicsClearanceProof } from "../../services/AutoMoviePhysicsClearanceProof";
import type { IChangingShapes } from "./IChangingShapes";
import type { IClearancePair } from "./IClearancePair";
import type { IClearancePart } from "./IClearancePart";
import type { IClearancePose } from "./IClearancePose";
import { boundPartTravel } from "./boundPartTravel";
import { prepareClearancePart } from "./prepareClearancePart";

/**
 * Prepare a request-scoped cache for time- or parameter-varying link solids.
 *
 * Each distinct immutable `readonly IAutoMovieRigSolid[]` returned by `shapes.solids` is
 * prepared at most once per proof, and each `(link, pose)` queries `shapes.solids` at most once.
 * Static links (where `solids` returns `null`) incur no preparation and return the original pair.
 */
export function prepareChangingShapes(
  links: readonly AutoMoviePhysicsClearancePreparing.ILink[],
  shapes: AutoMoviePhysicsClearanceProof.IShapes,
  slack: number,
): IChangingShapes {
  const prepareLinks = AutoMoviePhysicsClearancePreparing.prepareSelections();
  const bySolids: Map<
    readonly IAutoMovieRigSolid[],
    Omit<IClearancePart, "link" | "spins">
  > = new Map();
  const byLinkPart: Map<number, Map<readonly IAutoMovieRigSolid[], IClearancePart>> =
    new Map();

  function partFor(
    link: number,
    pose: IClearancePose,
    fallback: IClearancePart,
  ): IClearancePart {
    let poseParts = pose.parts;
    if (poseParts === undefined) {
      poseParts = new Map();
      pose.parts = poseParts;
    }
    const cached = poseParts.get(link);
    if (cached !== undefined) return cached === null ? fallback : cached;
    const solids: readonly IAutoMovieRigSolid[] | null = shapes.solids(
      link,
      pose.at,
    );
    if (solids === null) {
      poseParts.set(link, null);
      return fallback;
    }
    let perLink = byLinkPart.get(link);
    if (perLink === undefined) {
      perLink = new Map();
      byLinkPart.set(link, perLink);
    }
    let part = perLink.get(solids);
    if (part === undefined) {
      let base = bySolids.get(solids);
      if (base === undefined) {
        const prepared = prepareLinks({
          links: [{ parent: -1, line: links[link]!.line, solids }],
        });
        base = prepareClearancePart(prepared.value, 0, slack);
        bySolids.set(solids, base);
      }
      part = { ...base, link, spins: false };
      perLink.set(solids, part);
    }
    poseParts.set(link, part);
    return part;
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

  function encloseBall(
    a: Float64Array,
    b: Float64Array,
    pad: number,
  ): Float64Array {
    const cx: number = (a[0]! + b[0]!) / 2;
    const cy: number = (a[1]! + b[1]!) / 2;
    const cz: number = (a[2]! + b[2]!) / 2;
    const dx: number = b[0]! - a[0]!;
    const dy: number = b[1]! - a[1]!;
    const dz: number = b[2]! - a[2]!;
    const halfApart: number = Math.sqrt(dx * dx + dy * dy + dz * dz) / 2;
    const radius: number = Math.max(a[3]!, b[3]!) + halfApart + pad;
    return Float64Array.of(cx, cy, cz, radius);
  }

  return {
    pairAt(pair: IClearancePair, pose: IClearancePose): IClearancePair {
      if (pair.type === "measured") return pair;
      const a: IClearancePart = partFor(pair.a.link, pose, pair.a);
      const b: IClearancePart = partFor(pair.b.link, pose, pair.b);
      if (a === pair.a && b === pair.b) return pair;
      return {
        ...pair,
        a,
        b,
        balls: Float64Array.of(
          a.ball[0]!,
          a.ball[1]!,
          a.ball[2]!,
          a.ball[3]!,
          b.ball[0]!,
          b.ball[1]!,
          b.ball[2]!,
          b.ball[3]!,
        ),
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
      const a: IClearancePart = partFor(part.link, from, part);
      const b: IClearancePart = from === to ? a : partFor(part.link, to, part);
      const activePart: IClearancePart =
        a === part && b === part && change === 0
          ? part
          : {
              ...a,
              ball: encloseBall(a.ball, b.ball, change),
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
      const total: number = rigid + change;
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
      const changeA: number = readChange(part.link, from, pose.at);
      const changeB: number = readChange(part.link, pose.at, to);
      if (changeA < 0 || changeB < 0) return -1;
      const change: number = Math.max(changeA, changeB);
      if (change === Infinity) return Infinity;
      const current: IClearancePart = partFor(part.link, pose, part);
      const activePart: IClearancePart =
        current === part && change === 0
          ? part
          : {
              ...current,
              ball: Float64Array.of(
                current.ball[0]!,
                current.ball[1]!,
                current.ball[2]!,
                current.ball[3]! + change,
              ),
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
      const total: number = rigid + change;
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
        partFor(pair.a.link, from, pair.a) !== pair.a ||
        partFor(pair.b.link, from, pair.b) !== pair.b ||
        partFor(pair.a.link, to, pair.a) !== pair.a ||
        partFor(pair.b.link, to, pair.b) !== pair.b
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
        readChange(pair.a.link, from, pose.at) !== 0 ||
        readChange(pair.a.link, pose.at, to) !== 0 ||
        readChange(pair.b.link, from, pose.at) !== 0 ||
        readChange(pair.b.link, pose.at, to) !== 0
      )
        return true;
      return (
        partFor(pair.a.link, pose, pair.a) !== pair.a ||
        partFor(pair.b.link, pose, pair.b) !== pair.b
      );
    },
  };
}
