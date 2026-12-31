import type { IGarmentCloth } from "./IGarmentCloth";
import { readGarmentStack } from "./readGarmentStack";

/**
 * The material that a run of triangles of one cloth gives a sheet: the measured
 * values of the cloth at its ply count, and nothing that a solver chooses.
 *
 * Dressing and carrying read it here, so a panel has one material whichever
 * of them holds it. Contact bands, tolerances, work limits and stretch limits
 * are stated by each of them on their own.
 */
export function readClothRun(
  cloth: IGarmentCloth,
  density: number,
  thickness: number,
  stack: number,
) {
  return {
    material: cloth.id,
    ...(cloth.damping === undefined ? {} : { retardation: cloth.damping }),
    ...readGarmentStack(cloth, density, thickness, stack),
  };
}
