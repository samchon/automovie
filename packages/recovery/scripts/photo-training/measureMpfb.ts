import { AutoMovieGeometryMeshExtract } from "@automovie/geometry";

import { centralProfileWidth } from "../../src/internal/photo-runtime/photo-fit/centralProfileWidth";

/**
 * Measure orthographic silhouette runs as fractions of standing height.
 *
 * Supply aligned XYZ metres with Z up and a body-only triangle or quad mesh
 * whose physical extent is representable on each axis.
 * Quads use the diagonal joining corners 0 and 2. Levels increase from soles
 * to crown, excluding both.
 * All front widths precede all side depths. A missing run invalidates the sample.
 *
 * A vertex on a level counts as above it, as in `AutoMovieGeometryMeshExtract.outline`.
 */
export function measureMpfb(
  vertices: Float64Array,
  faces: readonly (readonly number[])[],
  levels: readonly number[],
): number[] {
  let floor: number = Infinity;
  let crown: number = -Infinity;
  let left: number = Infinity, right: number = -Infinity;
  let back: number = Infinity, front: number = -Infinity;
  for (let i: number = 0; i < vertices.length; i += 3) {
    left = Math.min(left, vertices[i]!);
    right = Math.max(right, vertices[i]!);
    back = Math.min(back, vertices[i + 1]!);
    front = Math.max(front, vertices[i + 1]!);
    floor = Math.min(floor, vertices[i + 2]!);
    crown = Math.max(crown, vertices[i + 2]!);
  }
  const height: number = crown - floor;
  // Detects arithmetic overflow in mesh stature span.
  if (height <= 0 || height === Infinity)
    throw new Error("Expected positive finite MPFB stature");
  // A weighted section crossing can be finite even when the physical span
  // of its source mesh overflows in one of the two orthographic views.
  if (right - left === Infinity || front - back === Infinity)
    throw new RangeError("Unrepresentable MPFB mesh extent for section crossing");
  const cuts: number[] = [];
  let previous: number = floor;
  for (const level of levels) {
    const cut: number = floor + level * height;
    if (cut <= previous || cut >= crown)
      throw new Error("Expected distinct ascending levels between soles and crown");
    cuts.push(cut);
    previous = cut;
  }
  const {
    firstAxis,
    secondAxis,
  }: ReturnType<typeof AutoMovieGeometryMeshExtract.projectParallelSections> =
    AutoMovieGeometryMeshExtract.projectParallelSections(vertices, faces, cuts, 2);
  const rows: readonly (readonly AutoMovieGeometryMeshExtract.IProjectedSectionInterval[])[] = [
    ...firstAxis,
    ...secondAxis,
  ];
  return rows.map(
    (
      runs: readonly AutoMovieGeometryMeshExtract.IProjectedSectionInterval[],
      i: number,
    ): number => {
      const width: number | null = centralProfileWidth(runs);
      const ratio: number = (width ?? 0) / height;
      // Detects arithmetic overflow in the normalized silhouette width ratio.
      if (ratio <= 0 || ratio === Infinity)
        throw new Error(`Missing or invalid MPFB silhouette width at row ${i}`);
      return ratio;
    },
  );
}
