import { AutoMovieGeometryMatrix3 } from "@automovie/geometry";
/** Row orthogonality and handedness for a world-to-camera rotation. */
export function checkPhotoRotation(rotation: readonly number[]): string | null {
  if (rotation.length !== 9 || !rotation.every((value: number): boolean => Math.abs(value) < Infinity))
    return "The camera rotation needs nine finite coefficients.";
  // Each three-term dot of unit rows has at most five rounded
  // operations. Allow one additional rounded input per product.
  const precision: number = 8 * Number.EPSILON;
  // An orthonormal row cannot have a coefficient larger than its length.
  if (rotation.some((value: number): boolean => Math.abs(value) > 1 + precision))
    return "The camera rotation must have orthonormal rows.";
  const gram: number[] = AutoMovieGeometryMatrix3.multiply(
    rotation,
    AutoMovieGeometryMatrix3.transpose(rotation),
  );
  if (gram.some((value: number, i: number): boolean =>
    Math.abs(value - (i % 4 === 0 ? 1 : 0)) > precision))
    return "The camera rotation must have orthonormal rows.";
  if (
    AutoMovieGeometryMatrix3.determinantOfRows([rotation.slice(0, 3), rotation.slice(3, 6), rotation.slice(6)]) <=
    0
  )
    return "The camera rotation must preserve orientation.";
  return null;
}
