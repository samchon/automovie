import { AutoMovieGeometryMath as Math3 } from "@automovie/geometry";

import type { ILooseCase } from "./ILooseCase";
import type { ILooseState } from "./ILooseState";

/**
 * Analytically place pure hanging cord strands at their exact static equilibrium
 * (plumb line for 1 fixed endpoint, or 1D catenary solved via safeguarded Newton
 * steps for 2 fixed endpoints) before settling verification.
 *
 * Returns a state with updated `places` when any strand was solved analytically,
 * or the input `state` unchanged otherwise.
 */
export function solveCatenaryRest(
  one: ILooseCase,
  state: ILooseState,
): ILooseState {
  const { cords, meshes, rigids, solids, holds, bends, curls, laws, pieces, lengths, ties, props: { gravity } } = one;
  if (
    cords.length === 0 ||
    meshes !== null ||
    rigids.length > 0 ||
    solids.length > 0 ||
    holds.length > 0 ||
    bends.length > 0 ||
    curls.length > 0 ||
    laws.length > 0
  )
    return state;
  const gMag: number = Math3.hypot(gravity.x, gravity.y, gravity.z);
  if (!(gMag > 0)) return state;
  const dx: number = gravity.x / gMag;
  const dy: number = gravity.y / gMag;
  const dz: number = gravity.z / gMag;
  const tiedSet: Set<number> = new Set(ties.map(({ point }) => point));
  if (tiedSet.size === 0) return state;

  let places: Float64Array | null = null;
  for (const cord of cords) {
    if (cord.cord.closed) continue;
    // Build strand adjacency from piece edges.
    const adj: Map<number, { readonly to: number; readonly len: number }[]> = new Map();
    for (let p: number = cord.start; p < cord.start + cord.pieces; ++p) {
      const a: number = pieces[2 * p]!;
      const b: number = pieces[2 * p + 1]!;
      const len: number = state.lengths[p] ?? lengths[p]!;
      if (!adj.has(a)) adj.set(a, []);
      if (!adj.has(b)) adj.set(b, []);
      adj.get(a)!.push({ to: b, len });
      adj.get(b)!.push({ to: a, len });
    }
    for (const strand of cord.strands) {
      if (strand.length < 2) continue;
      // Verify simple open chain: every vertex has degree <= 2, exactly two degree-1 endpoints.
      const endpoints: number[] = [];
      let simple: boolean = true;
      for (const pt of strand) {
        const deg: number = adj.get(pt)?.length ?? 0;
        if (deg === 1) endpoints.push(pt);
        else if (deg !== 2) {
          simple = false;
          break;
        }
      }
      if (!simple || endpoints.length !== 2) continue;
      const fixedInStrand: number[] = strand.filter((pt) => tiedSet.has(pt));
      if (fixedInStrand.length === 0 || fixedInStrand.length > 2) continue;
      if (!fixedInStrand.every((pt) => endpoints.includes(pt))) continue;

      // Walk the chain from the first fixed endpoint.
      const startPt: number = fixedInStrand[0]!;
      const chain: number[] = [startPt];
      const segLengths: number[] = [];
      let prev: number = -1;
      let curr: number = startPt;
      while (chain.length < strand.length) {
        const nextEdge = adj.get(curr)!.find((edge) => edge.to !== prev);
        if (!nextEdge) break;
        segLengths.push(nextEdge.len);
        prev = curr;
        curr = nextEdge.to;
        chain.push(curr);
      }
      if (chain.length !== strand.length) continue;
      places ??= state.places.slice();
      const x0: number = places[3 * startPt]!;
      const y0: number = places[3 * startPt + 1]!;
      const z0: number = places[3 * startPt + 2]!;

      if (fixedInStrand.length === 1) {
        // Exact plumb line along gravity direction.
        let cum: number = 0;
        for (let i: number = 1; i < chain.length; ++i) {
          cum += segLengths[i - 1]!;
          const pt: number = chain[i]!;
          places[3 * pt] = x0 + cum * dx;
          places[3 * pt + 1] = y0 + cum * dy;
          places[3 * pt + 2] = z0 + cum * dz;
        }
        continue;
      }

      // Two fixed endpoints: exact 1D hanging catenary.
      const endPt: number = chain[chain.length - 1]!;
      const x1: number = places[3 * endPt]!;
      const y1: number = places[3 * endPt + 1]!;
      const z1: number = places[3 * endPt + 2]!;
      const rx: number = x1 - x0;
      const ry: number = y1 - y0;
      const rz: number = z1 - z0;
      const spanDist: number = Math3.hypot(rx, ry, rz);
      let totalLen: number = 0;
      for (let i: number = 0; i < segLengths.length; ++i) totalLen += segLengths[i]!;
      if (!(totalLen > spanDist + 1e-9)) continue;

      // Vertical displacement along `up = -down`.
      const upX: number = -dx;
      const upY: number = -dy;
      const upZ: number = -dz;
      const deltaY: number = rx * upX + ry * upY + rz * upZ;
      const hx: number = rx - deltaY * upX;
      const hy: number = ry - deltaY * upY;
      const hz: number = rz - deltaY * upZ;
      const dh: number = Math3.hypot(hx, hy, hz);
      if (dh <= 1e-9) {
        // Vertically aligned pins: hangs straight down then straight up.
        const downDist: number = 0.5 * (totalLen - deltaY);
        let cum: number = 0;
        for (let i: number = 1; i < chain.length - 1; ++i) {
          cum += segLengths[i - 1]!;
          const depth: number = cum <= downDist ? cum : 2 * downDist - cum;
          const pt: number = chain[i]!;
          places[3 * pt] = x0 + depth * dx;
          places[3 * pt + 1] = y0 + depth * dy;
          places[3 * pt + 2] = z0 + depth * dz;
        }
        continue;
      }

      const rad: number = Math.sqrt(Math.max(0, totalLen * totalLen - deltaY * deltaY));
      const targetRatio: number = rad / dh;
      if (!(targetRatio > 1 + 1e-12)) continue;
      // Solve sinh(z) / z = targetRatio via safeguarded Newton iterations.
      let z: number =
        targetRatio < 3
          ? Math.sqrt(6 * (targetRatio - 1))
          : Math3.log(2 * targetRatio) + Math3.log(Math3.log(2 * targetRatio));
      let low: number = 0;
      let high: number = Math.max(z * 2, 1);
      while (sinhOf(high) < targetRatio * high && high < 700) high *= 2;
      for (let iter: number = 0; iter < 12; ++iter) {
        const f: number = sinhOf(z) - targetRatio * z;
        if (Math.abs(f) <= 1e-13 * targetRatio * z) break;
        if (f < 0) low = z;
        else high = z;
        const df: number = coshOf(z) - targetRatio;
        const cand: number = df > 0 ? z - f / df : 0.5 * (low + high);
        z = cand > low && cand < high ? cand : 0.5 * (low + high);
      }
      const aParam: number = dh / (2 * z);
      const tParam: number = 0.5 * Math3.log((totalLen + deltaY) / (totalLen - deltaY));
      const xm: number = 0.5 * dh - aParam * tParam;
      const s0: number = aParam * sinhOf(-xm / aParam);
      const cosh0: number = coshOf(-xm / aParam);
      if (
        !(aParam > 0 && Number.isFinite(aParam)) ||
        !Number.isFinite(tParam) ||
        !Number.isFinite(xm) ||
        !Number.isFinite(s0) ||
        !Number.isFinite(cosh0)
      )
        continue;
      const ux: number = hx / dh;
      const uy: number = hy / dh;
      const uz: number = hz / dh;

      const nextCoords: Float64Array = new Float64Array(3 * (chain.length - 2));
      let allFinite: boolean = true;
      let cum: number = 0;
      for (let i: number = 1; i < chain.length - 1; ++i) {
        cum += segLengths[i - 1]!;
        const v: number = (s0 + cum) / aParam;
        // Branch on sign of v to prevent catastrophic cancellation when v << -1.
        const asinhV: number =
          v >= 0
            ? Math3.log(v + Math3.hypot(v, 1))
            : -Math3.log(-v + Math3.hypot(v, 1));
        const xi: number = xm + aParam * asinhV;
        const yi: number = aParam * (coshOf((xi - xm) / aParam) - cosh0);
        const px: number = x0 + xi * ux + yi * upX;
        const py: number = y0 + xi * uy + yi * upY;
        const pz: number = z0 + xi * uz + yi * upZ;
        if (!(Number.isFinite(px) && Number.isFinite(py) && Number.isFinite(pz))) {
          allFinite = false;
          break;
        }
        const slot: number = 3 * (i - 1);
        nextCoords[slot] = px;
        nextCoords[slot + 1] = py;
        nextCoords[slot + 2] = pz;
      }
      if (!allFinite) continue;
      for (let i: number = 1; i < chain.length - 1; ++i) {
        const pt: number = chain[i]!;
        const slot: number = 3 * (i - 1);
        places[3 * pt] = nextCoords[slot]!;
        places[3 * pt + 1] = nextCoords[slot + 1]!;
        places[3 * pt + 2] = nextCoords[slot + 2]!;
      }
    }
  }
  return places ? { ...state, places, before: places, rest: places } : state;
}

function sinhOf(x: number): number {
  return 0.5 * (Math3.exp(x) - Math3.exp(-x));
}

function coshOf(x: number): number {
  return 0.5 * (Math3.exp(x) + Math3.exp(-x));
}
