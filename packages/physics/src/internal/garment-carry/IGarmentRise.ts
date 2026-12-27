/**
 * Read which point of a surface stands farthest out through a flat triangle over it.
 *
 * @param positions Three numbers for each row of the surface.
 * @param normals Three numbers for each row: a vector of any length out of the surface.
 * @param from Face of the surface below the triangle, where the walk begins.
 * @param triangle Corners of the triangle.
 * @param up A direction that points from the surface to the side on which the triangle belongs.
 * @param reach Height in metres over the triangle beyond which a point belongs to something else.
 * @param out Receives the shares of the corners in the place of the triangle that the point stands at, the unit normal
 *   of the surface at the point, and how far along it the plane lies that the triangle has to clear.
 * @returns How far the point stands out through the triangle along that normal in metres, negative where it stays
 *   below, and `-Infinity` where no point of the surface lies within the outline.
 */
export type IGarmentRise = (
  positions: ArrayLike<number>, normals: ArrayLike<number>, from: number, triangle: ArrayLike<number>,
  up: ArrayLike<number>, reach: number, out: Float64Array,
) => number;
