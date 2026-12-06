import type { ISnapshotInspectionSurfacesDisplaced } from "./ISnapshotInspectionSurfacesDisplaced";

/**
 * The farthest a material's displacement map moves a vertex along its normal,
 * in the mesh's local units: three.js adds `map * scale + bias` with the map
 * read in [0, 1].
 */
export function displacementReach(
  material: ISnapshotInspectionSurfacesDisplaced,
): number {
  const scale: number = material.displacementScale ?? 1;
  const bias: number = material.displacementBias ?? 0;
  return Math.max(Math.abs(bias), Math.abs(scale + bias));
}
