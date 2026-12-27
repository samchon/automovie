import type { ILooseFabric } from "./ILooseFabric";

/**
 * Tell how the three strains of a triangle give way for its forces, three numbers for each.
 *
 * @returns `null` for matter whose strains do not depend on each other.
 */
export function readSheetGives(
  { stretch, shear, contraction }: ILooseFabric,
  area: number,
): Float64Array | null {
  if (contraction === null) return null;
  if (stretch === null) return new Float64Array(9);
  const own: number = 1 / (stretch * area);
  return Float64Array.of(
    own,
    -contraction * own,
    0,
    -contraction * own,
    own,
    0,
    0,
    0,
    1 / (shear! * area),
  );
}
