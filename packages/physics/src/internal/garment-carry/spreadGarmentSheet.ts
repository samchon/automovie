import type { IGarmentSheet } from "./IGarmentSheet";
import { measureGarmentFace } from "./measureGarmentFace";

/**
 * Pass over the faces that hang together with a first one inside a ball.
 *
 * Skin on two sides of a fold or on two limbs lies within one ball, but the way
 * from one to the other over the surface leaves it.
 *
 * @param see Is told each face and ends the walk by returning `true`.
 * @returns Whether `see` ended it.
 */
export function spreadGarmentSheet(
  sheet: IGarmentSheet, positions: ArrayLike<number>, from: number,
  [x, y, z]: readonly [number, number, number], radius: number, see: (
    face: number,
  ) => boolean,
): boolean {
  const seen: Set<number> = new Set([from]);
  const shares: Float64Array = new Float64Array(3);
  const square: number = radius * radius;
  for (const face of seen) {
    if (see(face)) return true;
    for (let corner: number = 0; corner < 3; ++corner) {
      const row: number = sheet.indices[3 * face + corner]!;
      for (let i: number = sheet.starts[row]!; i < sheet.starts[row +
        1]!; ++i) {
        const next: number = sheet.faces[i]!;
        if (
          !seen.has(next) &&
          measureGarmentFace(sheet.indices, positions, next, x, y, z, shares) <= square
        )
          seen.add(next);
      }
    }
  }
  return false;
}
