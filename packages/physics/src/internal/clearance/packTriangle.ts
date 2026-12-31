import {
  AutoMovieGeometryMath,
  AutoMovieGeometrySeparationOperations,
} from "@automovie/geometry";

/**
 * Take one triangle as a convex solid without thickness.
 *
 * @param corners Nine numbers from `at` on.
 */
export function packTriangle(
  corners: Float64Array,
  at: number,
): AutoMovieGeometrySeparationOperations.ISeparationCore {
  const ax: number = corners[at]!, ay: number = corners[at +
    1]!, az: number = corners[at +
    2]!;
  const bx: number = corners[at +
    3]! -
    ax, by: number = corners[at +
    4]! -
    ay, bz: number = corners[at +
    5]! -
    az;
  const cx: number = corners[at +
    6]! -
    ax, cy: number = corners[at +
    7]! -
    ay, cz: number = corners[at +
    8]! -
    az;
  const x: number = by * cz -
    bz * cy, y: number = bz * cx -
    bx * cz, z: number = bx * cy -
    by * cx;
  const length: number = AutoMovieGeometryMath.hypot(x, y, z);
  const normal = { x: x / length, y: y / length, z: z / length };
  return AutoMovieGeometrySeparationOperations.assembleSeparationCore(
    { position: { x: ax, y: ay, z: az }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
    [
      { x: 0, y: 0, z: 0 },
      { x: bx, y: by, z: bz },
      { x: cx, y: cy, z: cz },
    ],
    [
      [0, 1, 2],
      [0, 2, 1],
    ],
    [normal, { x: -normal.x, y: -normal.y, z: -normal.z }],
    0,
  );
}
