import { AutoMovieGeometryMath } from "@automovie/geometry";

import { upperSum } from "../clearance/upperSum";
import type { ICloseCollector } from "./ICloseCollector";
import type { ILooseClose } from "./ILooseClose";
import type { ILooseCross } from "./ILooseCross";
import type { ILooseGlue } from "./ILooseGlue";
import type { ILooseRun } from "./ILooseRun";
import type { ILooseState } from "./ILooseState";
import type { ILooseSweep } from "./ILooseSweep";
import type { ILooseWatch } from "./ILooseWatch";
import { contactOffset } from "./contactOffset";
import { meshFeaturesApart } from "./meshFeaturesApart";
import { measureOnChart } from "./measureOnChart";

/**
 * Create a streaming close-contact filter shared by `listClose` and the fresh-watch
 * first pass of `searchMeshes`, retaining identical thresholds, filters and ordering.
 */
export function createCloseCollector(
  { one, meshes: { crosses }, sweep: { before }, from: { swept }, radii, glues }: IGiven,
  way: number,
): ICloseCollector {
  const { matters, owners, rest, meshes } = one;
  const { facets, edges: lines, components, charts } = meshes!;
  const close: ILooseClose[] = [];
  let words: number[] | undefined;
  let pair: number = 0;

  // Only the first distance test is independent of lips, glue and rest shape.
  // Each word covers 32 consecutive calls, including folded and accepted pairs.
  function reject(index: number): void {
    const word: number = Math.floor(index / 32);
    words![word] = (words![word] ?? 0) | (1 << (index % 32));
  }
  /** Points that lie in each other since a cut parted them. */
  const rawLips = swept?.lips ?? [];
  const lips: ReadonlySet<string> | null =
    rawLips.length > 0
      ? new Set(rawLips.flatMap(([a, b]) => [`${a}/${b}`, `${b}/${a}`]))
      : null;
  const stuck: ReadonlySet<string> | null =
    glues.some(({ solid }) => solid < 0)
      ? new Set(
          glues.flatMap(({ point, solid, points }) =>
            solid < 0
              ? [`${point}/${[...points].sort((a, b) => a - b).join()}`]
              : [],
          ),
        )
      : null;

  function add(
    points: readonly number[],
    shares: readonly number[],
    own: number,
    weights: ArrayLike<number>,
  ): void {
    if (lips !== null) {
      for (let i: number = 0; i < own; ++i)
        for (let j: number = own; j < points.length; ++j)
          if (lips.has(`${points[i]!}/${points[j]!}`)) return;
    }
    const x = contactOffset(before, points, shares, own, 0);
    const y = contactOffset(before, points, shares, own, 1);
    const z = contactOffset(before, points, shares, own, 2);
    let need = 0;
    for (let k = 0; k < points.length; ++k)
      need += Math.abs(shares[k]!) * radii[points[k]!]!;
    const gap = AutoMovieGeometryMath.hypot(x, y, z);
    // Where both cross already no side is known, and they go through each other until they are apart.
    if (gap === 0) return;
    const reach = upperSum(need, 2 * way);
    if (gap > reach && meshFeaturesApart(
      before, points[0]!, points[1]!, points[2]!, points[3]!, own === 1, weights, reach,
    )) return;
    const a: number = owners[points[0]!]!;
    const b: number = owners[points[own]!]!;
    if (a === b && components[points[0]!] === components[points[own]!]) {
      // Neighbours keep no more than what parts them without strain. Of a sheet that states its flat
      // pieces `rest` tells only where it begins, which may already be drawn apart.
      const flat: number | null = charts
        ? measureOnChart(charts, points, shares)
        : null;
      if (flat !== null) need = Math.min(need, flat);
      else {
        const u = contactOffset(rest, points, shares, own, 0);
        const v = contactOffset(rest, points, shares, own, 1);
        const w = contactOffset(rest, points, shares, own, 2);
        need = Math.min(need, AutoMovieGeometryMath.hypot(u, v, w));
      }
    }
    const cross: ILooseCross = crosses.get(
      Math.min(a, b) * matters.length + Math.max(a, b),
    )!;
    const { still } = cross.rule;
    close.push({
      points,
      shares,
      own,
      gap,
      need,
      up: [x / gap, y / gap, z / gap],
      still: still === null || a === b
        ? null
        : a < b
          ? still
          : still === 0
            ? 1
            : 0,
      cross,
    });
  }

  return {
    close,
    record(places: Float64Array): ILooseWatch["apart"] {
      if (before !== places || way === Infinity) return undefined;
      pair = 0;
      words = [];
      return { words, way, radii };
    },
    addCorner(
      point: number,
      facet: number,
      distSq: number,
      weights: ArrayLike<number>,
    ): void {
      const a: number = facets[3 * facet]!;
      const b: number = facets[3 * facet + 1]!;
      const c: number = facets[3 * facet + 2]!;
      const reach: number = upperSum(upperSum(radii[point]!, Math.max(radii[a]!, radii[b]!, radii[c]!)), 2 * way);
      const index: number = words ? pair++ : 0;
      if (distSq > reach * reach && meshFeaturesApart(before, point, a, b, c, true, weights, reach)) {
        if (words && distSq < Infinity) reject(index);
        return;
      }
      if (
        stuck !== null &&
        stuck.has(`${point}/${[a, b, c].sort((p, q) => p - q).join()}`)
      )
        return;
      add([point, a, b, c], [1, -weights[0]!, -weights[1]!, -weights[2]!], 1, weights);
    },
    addEdge(
      edge: number,
      other: number,
      distSq: number,
      weights: ArrayLike<number>,
    ): void {
      const a: number = lines[2 * edge]!;
      const b: number = lines[2 * edge + 1]!;
      const c: number = lines[2 * other]!;
      const d: number = lines[2 * other + 1]!;
      const reach: number = upperSum(upperSum(Math.max(radii[a]!, radii[b]!), Math.max(radii[c]!, radii[d]!)), 2 * way);
      const index: number = words ? pair++ : 0;
      if (distSq === Infinity) {
        // A folded edge belongs to point contact. A finite separation
        // whose square overflowed still needs a separating bound.
        const folded = (i: number, j: number): boolean =>
          before[3 * i] === before[3 * j] &&
          before[3 * i + 1] === before[3 * j + 1] &&
          before[3 * i + 2] === before[3 * j + 2];
        if (folded(a, b) || folded(c, d)) return;
      }
      if (distSq > reach * reach && meshFeaturesApart(before, a, b, c, d, false, weights, reach)) {
        if (words && distSq < Infinity) reject(index);
        return;
      }
      const first: number = weights[0]!;
      const second: number = weights[1]!;
      add([a, b, c, d], [1 - first, first, second - 1, -second], 2, weights);
    },
  };
}

/** What of a small step this asks. */
interface IGiven extends Pick<ILooseRun, "one" | "meshes" | "radii"> {
  readonly glues: readonly ILooseGlue[];
  readonly sweep: Pick<ILooseSweep, "before">;
  readonly from: Pick<ILooseState, "swept">;
}
