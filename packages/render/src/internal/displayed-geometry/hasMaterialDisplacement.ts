import type { IMaterialWithDisplacement } from "./IMaterialWithDisplacement";

/**
 * Whether the material has a displacement texture assigned.
 */
export function hasMaterialDisplacement(
  material: IMaterialWithDisplacement,
): boolean {
  return (material.displacementMap ?? null) !== null;
}
