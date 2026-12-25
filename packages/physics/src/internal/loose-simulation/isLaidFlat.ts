import type { IAutoMovieRigLooseSheet } from "@automovie/interface";

/** Whether a sheet states the flat shape of all of its triangles. */
export function isLaidFlat(
  { flat, triangles }: IAutoMovieRigLooseSheet,
): boolean {
  return flat !== undefined &&
    flat.length === 2 * triangles.length &&
    flat.every(Number.isFinite);
}
