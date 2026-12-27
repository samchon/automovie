import { AutoMovieGeometryMath } from "@automovie/geometry";

/**
 * Whether a product of two factors stayed a normal number, so its error bound
 * holds.
 */
export function normalProduct(product: number, a: number, b: number): boolean {
  return a === 0 || b === 0 || Math.abs(product) >= MINIMUM_NORMAL;
}

/** Two to the power -1022. */
const MINIMUM_NORMAL: number = AutoMovieGeometryMath.pow(2, -1022);
