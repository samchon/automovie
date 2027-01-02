import { AutoMovieGeometryMath } from "@automovie/geometry";

import { lowerSum } from "../clearance/lowerSum";
import { upperDiv } from "../clearance/upperDiv";
import { upperHypot3 } from "../clearance/upperHypot3";
import { upperSum } from "../clearance/upperSum";
import { STATE } from "../free-flight/STATE";
import { upperFrameProduct } from "../surface-gap/upperFrameProduct";
import type { ILooseCase } from "./ILooseCase";
import type { ILooseGap } from "./ILooseGap";
import type { ILooseHit } from "./ILooseHit";
import type { ILooseMeet } from "./ILooseMeet";
import { proveRigidGap } from "./proveRigidGap";

/**
 * Check the full step of a listed rigid pair, including separation and return.
 *
 * Bound the relative centre cubic by its three nonzero displacement
 * controls. Add both surface excursions from prepareNearing. A led
 * surface already includes the movement of its origin. Equal endpoint
 * attitudes do not imply a stationary surface.
 */
export function findRigidCrossing(
  one: ILooseCase,
  gaps: readonly ILooseGap[],
  hits: readonly Pick<ILooseHit, "meet">[],
  before: Float64Array,
  after: Float64Array,
  start: number,
  end: number,
  surfaces: Float64Array,
  budget?: { left: number },
): { a: number; b: number; way: number } | null {
  const { solids, rigids, carriers, distance } = one;
  const h: number = lowerSum(end, -start);
  const short: number = h > 0 ? Math.max(0, AutoMovieGeometryMath.adjacentFloat64(h / 3, false)) : 0;
  const long: number = upperDiv(upperSum(end, -start), 3);
  let answered: Set<ILooseMeet> | undefined;
  let worst: { a: number; b: number; way: number } | null = null;
  let scratch: Float64Array | undefined;
  let release: (() => void) | undefined;
  try {
    for (const { meet, gap, reading, lower, upper } of gaps) {
      if (meet.rule.kind === "passes") continue;
      one.work?.debit("operations");
      const { a, b } = meet;
      const i: number = solids[a].rigid, j: number = solids[b].rigid;
      const depth: number = Math.min(distance, lowerSum(solids[a].inner, solids[b].inner));
      const free: number = lowerSum(lower ?? reading.near, depth);
      const relative: number = controls(STATE * i, STATE * j);
      const travel: number = upperSum(relative, upperSum(
        surfaces[i], surfaces[j < 0 ? rigids.length + carriers[b] : j],
      ));
      if (travel < Infinity && travel <= free) continue;
      if (hits.length) answered ??= new Set(hits.map((hit) => hit.meet));
      const response: boolean = answered?.has(meet) ?? false;
      if (response && travel < Infinity && travel <= -(upper ?? reading.far)) continue;
      // From a contact or an existing overlap deeper than the passage threshold,
      // look forward for separation followed by a deep return. For a new endpoint
      // response look backwards for a missed earlier passage.
      const order = !response
        ? ((upper ?? reading.far) < -depth ? "forward" : "apart")
        : gap <= 0
          ? "forward"
          : "backward";
      if (travel < Infinity && proveRigidGap(one, meet, before, after, start, end, depth, budget, order, borrow)) continue;
      // An overflowing ratio cannot exclude the pair.
      const way: number = free > 0 && travel / free < Number.MAX_VALUE ? upperDiv(travel, free) : Infinity;
      if (!worst || way > worst.way) worst = { a, b, way };
    }
    return worst;
  } finally {
    retire();
  }

  function retire(): void {
    const previous = release;
    release = undefined;
    previous?.();
  }

  // The poses occupy seven numbers per link even though only two links
  // are read. Grow once if a second moving body needs another cubic.
  function borrow(width: number): Float64Array {
    if (scratch && scratch.length >= width) return scratch;
    retire();
    scratch = undefined;
    release = one.work?.reserve(width * Float64Array.BYTES_PER_ELEMENT);
    scratch = new Float64Array(width);
    return scratch;
  }

  function controls(p: number, q: number): number {
    function component(axis: number, sign: number, control: number): number {
      const a: number = p + axis, b: number = q + axis;
      const chord: number = control === 1 ? 0 : upperSum(
        upperSum(sign * after[a], -sign * before[a]),
        q < 0 ? 0 : upperSum(sign * before[b], -sign * after[b]),
      );
      if (control === 3) return chord;
      const row: Float64Array = control === 1 ? before : after;
      const direction: number = control === 1 ? sign : -sign;
      const rate: number = upperSum(direction * row[a + 7], q < 0 ? 0 : -direction * row[b + 7]);
      return upperSum(chord, upperFrameProduct(rate < 0 ? short : long, rate));
    }
    function extent(axis: number, control: number): number {
      return Math.max(component(axis, 1, control), component(axis, -1, control));
    }
    let far: number = 0;
    for (let k: number = 1; k <= 3; ++k)
      far = Math.max(far, upperHypot3(extent(0, k), extent(1, k), extent(2, k)));
    return far;
  }
}
