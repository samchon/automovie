import type { IFabricStrainLimit } from "./IFabricStrainLimit";

/**
 * Approach the limit over one contact activation length on the longest
 * flat edge. No shorter edge starts to stiffen farther from the bound
 * in metres. Crossing this interval stores the same energy per area as stretching
 * the stiffer yarn from rest to the limit. Final admission still compares
 * the maximum singular value with the exact authored bound.
 */
export function fabricStrainLimit(stretch: number, modulus: number, approach: number): IFabricStrainLimit {
  const start = (1 + Math.max(0, stretch - approach)) ** 2;
  const end = (1 + stretch) ** 2;
  return { start, stiffness: end > start && Number.isFinite(end)
    ? modulus * ((end - 1) / (end - start)) ** 2 : 0 };
}
