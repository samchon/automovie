import type {
  IAutoMovieSolveSoftBodyCompliantSweep,
} from "@automovie/interface";

import type { ISoftBodyEdge } from "../soft-body-lattice/ISoftBodyEdge";
import type { ISoftBodyCompliant } from "./ISoftBodyCompliant";

/** Bind a distance sweep to fixed edges and step-scaled compliance. */
export function prepareSoftBodyCompliantSweepSolve(
  edges: readonly (readonly ISoftBodyEdge[])[],
  compliance: readonly number[],
  dt: number,
): ISoftBodyCompliant["sweep"] {
  const scale: number = 1 / (dt * dt);
  const tildes: number[] = compliance.map(
    (c: number): number => c * scale,
  );
  // Pre-flatten undirected edges (other >= particle) into parallel typed arrays
  // so every XPBD sweep executes a single linear loop with zero allocations.
  let edgeCount: number = 0;
  for (let particle: number = 0; particle < edges.length; ++particle) {
    const around: readonly ISoftBodyEdge[] = edges[particle]!;
    for (let j: number = 0; j < around.length; ++j)
      if (around[j]!.other >= particle) ++edgeCount;
  }
  const edgeA: Int32Array = new Int32Array(edgeCount);
  const edgeB: Int32Array = new Int32Array(edgeCount);
  const edgeSlot: Int32Array = new Int32Array(edgeCount);
  const edgeRest: Float64Array = new Float64Array(edgeCount);
  const edgeTilde: Float64Array = new Float64Array(edgeCount);
  let write: number = 0;
  for (let particle: number = 0; particle < edges.length; ++particle) {
    const around: readonly ISoftBodyEdge[] = edges[particle]!;
    for (let j: number = 0; j < around.length; ++j) {
      const edge: ISoftBodyEdge = around[j]!;
      if (edge.other < particle) continue;
      edgeA[write] = particle;
      edgeB[write] = edge.other;
      edgeSlot[write] = edge.slot;
      edgeRest[write] = edge.rest;
      edgeTilde[write] = tildes[edge.family]!;
      ++write;
    }
  }
  return (
    moment: Pick<
      IAutoMovieSolveSoftBodyCompliantSweep.IProps,
      "predicted" | "inverseMass" | "lambda"
    >,
  ): void => {
    const { predicted, inverseMass, lambda }: typeof moment = moment;
    for (let e: number = 0; e < edgeCount; ++e) {
      const particle: number = edgeA[e]!;
      const other: number = edgeB[e]!;
      const wi: number = inverseMass[particle]!;
      const wk: number = inverseMass[other]!;
      const tilde: number = edgeTilde[e]!;
      const denom: number = wi + wk + tilde;
      if (denom === 0) continue;
      const p3: number = particle * 3;
      const o3: number = other * 3;
      const dx: number = predicted[p3]! - predicted[o3]!;
      const dy: number = predicted[p3 + 1]! - predicted[o3 + 1]!;
      const dz: number = predicted[p3 + 2]! - predicted[o3 + 2]!;
      const length: number = Math.sqrt(dx * dx + dy * dy + dz * dz);
      if (length === 0) continue;
      const slot: number = edgeSlot[e]!;
      const delta: number =
        (-(length - edgeRest[e]!) - tilde * lambda[slot]!) / denom;
      lambda[slot]! += delta;
      const nx: number = dx / length;
      const ny: number = dy / length;
      const nz: number = dz / length;
      predicted[p3]! += wi * delta * nx;
      predicted[p3 + 1]! += wi * delta * ny;
      predicted[p3 + 2]! += wi * delta * nz;
      predicted[o3]! -= wk * delta * nx;
      predicted[o3 + 1]! -= wk * delta * ny;
      predicted[o3 + 2]! -= wk * delta * nz;
    }
  };
}
