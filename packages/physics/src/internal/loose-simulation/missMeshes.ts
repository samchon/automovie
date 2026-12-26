import { AutoMovieGeometryBinary64Operations, AutoMovieGeometryMath as Math3 } from "@automovie/geometry";

import type { ILooseMeshOrder } from "./ILooseMeshOrder";
import type { ILooseMeshShape } from "./ILooseMeshShape";
import type { ILooseMeshes } from "./ILooseMeshes";
import type { ILooseStrain } from "./ILooseStrain";
import type { ILooseStrained } from "./ILooseStrained";
import type { ILooseSweep } from "./ILooseSweep";
import type { ILooseThreadMatter } from "./ILooseThreadMatter";
import type { IMissScratch } from "./IMissScratch";
import { createStrained } from "./createStrained";
import { deformCell } from "./deformCell";
import { keepSlopes } from "./keepSlopes";
import { readThreadMatter } from "./readThreadMatter";
import { strainFacet } from "./strainFacet";

/**
 * Measure how far a small step leaves some point from where the matter between it and what holds it would have it, metres.
 *
 * Each cell was solved once, and those behind it changed it again. What each of them misses against its own force adds up
 * along the way to what holds the point.
 *
 * @param wear What stays of all strains.
 */
export function missMeshes(
  meshes: Pick<ILooseMeshes, "sheets" | "volumes">,
  shape: ILooseMeshShape,
  orders: readonly ILooseMeshOrder[],
  { places, before, length }: ILooseSweep,
  wear: Float64Array,
  { strains, sizes: solved }: ISolved,
  settles: boolean = false,
  allThreadMatters?: readonly (readonly (ILooseThreadMatter | null)[])[],
  scratch?: IMissScratch,
  allSingleMasks?: readonly (Uint8Array | undefined)[],
): number {
  let most: number = 0;
  const present: ILooseStrained = scratch ? scratch.present : createStrained();
  const past: ILooseStrained = scratch ? scratch.past : createStrained();
  const points: number[] = scratch ? scratch.points : [0, 0, 0];
  const invLen: number = settles ? 0 : 1 / length;
  for (let number: number = 0; number < meshes.sheets.length; ++number) {
    const sheet = meshes.sheets[number]!;
    const own = shape.sheets[number]!;
    const { first, count, areas, slopes, threads, mesh: { cells } } = own;
    const cellCount: number = areas.length;
    const triple: number = 3 * cellCount;
    const stays: Float64Array = wear.subarray(
      sheet.wear,
      sheet.wear + triple,
    );
    let lags: Float64Array;
    let misses: Float64Array;
    let wanted: Float64Array;
    let far: Float64Array;
    if (scratch !== undefined) {
      if (scratch.lags.length < triple) {
        scratch.lags = new Float64Array(triple);
        scratch.misses = new Float64Array(triple);
        scratch.wanted = new Float64Array(triple);
      }
      if (scratch.far.length < count)
        scratch.far = new Float64Array(count);
      lags = scratch.lags;
      misses = scratch.misses;
      wanted = scratch.wanted;
      far = scratch.far;
      lags.fill(0, 0, triple);
      misses.fill(0, 0, triple);
      wanted.fill(NaN, 0, triple);
      far.fill(0, 0, count);
    } else {
      lags = new Float64Array(triple);
      misses = new Float64Array(triple);
      wanted = new Float64Array(triple).fill(NaN);
      far = new Float64Array(count);
    }
    if (!settles) {
      for (let cell: number = 0; cell < cellCount; ++cell) {
        const lag: number = sheet.fabrics[cell]!.retardation * invLen;
        const at: number = 3 * cell;
        lags[at] = lag;
        lags[at + 1] = lag;
        lags[at + 2] = lag;
      }
    }
    const singleMask: Uint8Array | undefined = allSingleMasks?.[number];
    const single0: ReadonlySet<number> | null =
      singleMask === undefined && own.single[0]!.length > 0 ? new Set(own.single[0]!) : null;
    const single1: ReadonlySet<number> | null =
      singleMask === undefined && own.single[1]!.length > 0 ? new Set(own.single[1]!) : null;
    const cellStrains: Float64Array = strains[number]!.cells;
    for (let cell: number = 0; cell < cellCount; ++cell) {
      const area: number = areas[cell]!;
      if (area === 0) continue;
      const { contraction, stretch, across, shear } = sheet.fabrics[cell]!;
      const at: number = 3 * cell;
      const u: number = cellStrains[at]!;
      const v: number = cellStrains[at + 1]!;
      const w: number = cellStrains[at + 2]!;
      if (contraction !== null) {
        const give: number = stretch === null ? 0 : 1 / (stretch * area);
        wanted[at] = give * (u - contraction * v);
        wanted[at + 1] = give * (v - contraction * u);
        wanted[at + 2] = shear === null ? 0 : w / (shear * area);
      } else {
        if (shear !== 0)
          wanted[at + 2] = shear === null ? 0 : w / (shear * area);
        if (
          singleMask !== undefined
            ? (singleMask[cell]! & 1) !== 0
            : single0 !== null && single0.has(cell)
        )
          wanted[at] = stretch === null ? 0 : u / (stretch * area);
        if (
          singleMask !== undefined
            ? (singleMask[cell]! & 2) !== 0
            : single1 !== null && single1.has(cell)
        )
          wanted[at + 1] = across === null ? 0 : v / (across * area);
      }
    }
    const sheetMatters = allThreadMatters?.[number];
    const sheetThreads = strains[number]!.threads;
    for (let index: number = 0; index < threads.length; ++index) {
      const thread = threads[index]!;
      const matter: ILooseThreadMatter | null =
        sheetMatters !== undefined
          ? sheetMatters[index] ?? null
          : readThreadMatter(sheet, own, thread, stays);
      if (matter === null) continue;
      const { gives, retardations } = matter;
      const tStrains: Float64Array = sheetThreads[index]!;
      const axisOffset: number = thread.across ? 1 : 0;
      const facets = thread.facets;
      for (let edge: number = 0; edge < facets.length; ++edge) {
        const beside = facets[edge]!;
        const wVal: number = gives[edge]! * tStrains[edge]!;
        const lagVal: number = settles ? 0 : retardations[edge]! * invLen;
        for (let b: number = 0; b < beside.length; ++b) {
          const cell: number = beside[b]!;
          if (sheet.fabrics[cell]!.contraction !== null) continue;
          const row: number = 3 * cell + axisOffset;
          wanted[row] = wVal;
          lags[row] = lagVal;
        }
      }
    }
    for (let cell: number = 0; cell < cellCount; ++cell) {
      const area: number = areas[cell]!;
      if (area === 0) continue;
      const at: number = 3 * cell;
      points[0] = first + cells[at]!;
      points[1] = first + cells[at + 1]!;
      points[2] = first + cells[at + 2]!;
      const now: Float64Array = strainFacet(places, slopes, stays, cell, points, present, "values").values;
      const l0: number = lags[at]!;
      const l1: number = lags[at + 1]!;
      const l2: number = lags[at + 2]!;
      const old: Float64Array =
        l0 > 0 || l1 > 0 || l2 > 0
          ? strainFacet(before, slopes, stays, cell, points, past, "values").values
          : now;
      const w0: number = wanted[at]!;
      const m0: number = !Number.isNaN(w0) ? now[0]! - (w0 + l0 * old[0]!) / (1 + l0) : 0;
      misses[at] = m0;
      const w1: number = wanted[at + 1]!;
      const m1: number = !Number.isNaN(w1) ? now[1]! - (w1 + l1 * old[1]!) / (1 + l1) : 0;
      misses[at + 1] = m1;
      const w2: number = wanted[at + 2]!;
      const m2: number = !Number.isNaN(w2) ? now[2]! - (w2 + l2 * old[2]!) / (1 + l2) : 0;
      misses[at + 2] = m2;
      // Local worst-direction strain residual across the cell, catching all-held cells and shear orthogonal to branches.
      const cellStrain: number =
        0.5 * (Math.abs(m0 + m1) + Math3.hypot(m0 - m1, m2));
      const cellMiss: number = cellStrain * Math.sqrt(2 * area);
      if (cellMiss > most) most = cellMiss;
    }
    const branches = orders[sheet.matter]!.branches;
    for (let i: number = 0; i < branches.length; ++i) {
      const { cell, point, parent } = branches[i]!;
      let fp: number = far[parent]!;
      const area: number = areas[cell]!;
      if (area !== 0) {
        const s6: number = 6 * cell;
        const a: number = slopes[s6 + 2]!;
        const c: number = slopes[s6 + 3]!;
        const b: number = slopes[s6 + 4]!;
        const d: number = slopes[s6 + 5]!;
        const invFlat: number = 1 / (a * d - b * c);
        const c3: number = 3 * cell;
        const c0: number = cells[c3]!;
        const c1: number = cells[c3 + 1]!;
        const fromU: number = parent === c0 ? 0 : parent === c1 ? d * invFlat : -c * invFlat;
        const fromV: number = parent === c0 ? 0 : parent === c1 ? -b * invFlat : a * invFlat;
        const toU: number = point === c0 ? 0 : point === c1 ? d * invFlat : -c * invFlat;
        const toV: number = point === c0 ? 0 : point === c1 ? -b * invFlat : a * invFlat;
        const u: number = toU - fromU;
        const v: number = toV - fromV;
        fp +=
          (misses[c3]! * u * u +
            misses[c3 + 1]! * v * v +
            misses[c3 + 2]! * u * v) / Math.sqrt(u * u + v * v);
      }
      far[point] = fp;
      const absFp: number = Math.abs(fp);
      if (absFp > most) most = absFp;
    }
  }
  for (const [number, { matter, wear: from }] of meshes.volumes.entries()) {
    const { first, count, sizes, slopes, volume: { stiffness, contraction, retardation }, mesh: { cells } } = shape.volumes[number];
    const stays: Float64Array = wear.subarray(from, from + 9 * sizes.length);
    const lag: number = settles ? 0 : (retardation ?? 0) / length;
    const [rigidity, open]: [number, number] = [
      stiffness / (2 * (1 + contraction)),
      1 - 2 * contraction,
    ];
    const cellMisses: Float64Array = new Float64Array(sizes.length);
    for (let cell: number = 0; cell < sizes.length; ++cell) {
      if (!(sizes[cell]! > 0)) continue;
      const c4: number = 4 * cell;
      const p0: number = first + cells[c4]!;
      const p1: number = first + cells[c4 + 1]!;
      const p2: number = first + cells[c4 + 2]!;
      const p3: number = first + cells[c4 + 3]!;
      const corners: readonly number[] = [p0, p1, p2, p3];
      const kept = keepSlopes(slopes, stays, cell);
      const now: number = sizeOf(deformCell(places, kept, 0, corners)) - 1 - open;
      const old: number =
        lag > 0
          ? sizeOf(deformCell(before, kept, 0, corners)) - 1 - open
          : now;
      const miss: number =
        now -
        ((open * solved[number]![cell]!) / (rigidity * sizes[cell]!) +
          lag * old) /
          (1 + lag);
      cellMisses[cell] = miss;
      let maxEdgeSq: number = 0;
      for (let i: number = 0; i < 4; ++i) {
        const a3: number = 3 * corners[i]!;
        for (let j: number = i + 1; j < 4; ++j) {
          const b3: number = 3 * corners[j]!;
          const dx: number = places[a3]! - places[b3]!;
          const dy: number = places[a3 + 1]! - places[b3 + 1]!;
          const dz: number = places[a3 + 2]! - places[b3 + 2]!;
          const sq: number = dx * dx + dy * dy + dz * dz;
          if (sq > maxEdgeSq) maxEdgeSq = sq;
        }
      }
      const span: number =
        maxEdgeSq > 0
          ? Math.sqrt(maxEdgeSq)
          : AutoMovieGeometryBinary64Operations.powBinary64(6 * sizes[cell]!, 1 / 3);
      const localMiss: number = Math.abs(miss / 3) * span;
      if (localMiss > most) most = localMiss;
    }
    const far: Float64Array = new Float64Array(count);
    for (const { cell, point, parent } of orders[matter]!.branches) {
      far[point] = far[parent]!;
      if (!(sizes[cell]! > 0)) continue;
      const a: number = 3 * (first + point);
      const b: number = 3 * (first + parent);
      const dx: number = places[a]! - places[b]!;
      const dy: number = places[a + 1]! - places[b + 1]!;
      const dz: number = places[a + 2]! - places[b + 2]!;
      const long: number = Math.sqrt(dx * dx + dy * dy + dz * dz);
      far[point]! += (cellMisses[cell]! / 3) * long;
      most = Math.max(most, Math.abs(far[point]!));
    }
  }
  return most;
}

/** What a small step solved. */
interface ISolved {
  /** The strains of each sheet as they were solved. */
  readonly strains: readonly ILooseStrain[];

  /** What each tetrahedron of each volume gave for its size. */
  readonly sizes: readonly Float64Array[];
}

function sizeOf(f: Float64Array): number {
  return f[0] * (f[4] * f[8] -
    f[5] * f[7]) +
    f[1] * (f[5] * f[6] -
    f[3] * f[8]) +
    f[2] * (f[3] * f[7] -
    f[4] * f[6]);
}
