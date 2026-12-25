/**
 * Read to within how many metres the places of a cloth are known, a quarter of its thickness.
 *
 * The share is a guess: nobody sees so little at a cloth.
 */
export function readGarmentNear(thickness: number): number {
  return thickness / 4;
}
