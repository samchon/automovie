import { AutoMovieGeometryMatrix3 } from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type { IPhotoSubjectView } from "../../../photo/IPhotoSubjectView";
import type { IPhotoMaskExtent } from "./IPhotoMaskExtent";
import type { IPhotoMaskPlane } from "./IPhotoMaskPlane";

/**
 * Width and height of whatever a mask marks, seen by a placed camera from any
 * direction. The unit is that of the camera.
 *
 * The marked cells are laid on the plane along their lines of sight. A thing
 * with depth is measured as its shadow on the plane.
 *
 * Null when nothing is marked, when the mask reaches the edge of the image, or
 * when the plane is edge-on or runs behind the camera within the mask.
 *
 * @param mask One value for each pixel in rows, 0 outside the marked thing.
 * @param width Pixels of one row.
 * @param camera A camera of the masked image. Integer positions are pixel
 *   centres.
 */
export function measurePhotoMaskInPlane(
  mask: Uint8Array,
  width: number,
  camera: IPhotoSubjectView.ICamera,
  plane: IPhotoMaskPlane,
): IPhotoMaskExtent | null {
  if (!Number.isSafeInteger(width) || width < 1 || mask.length % width !== 0)
    throw new Error("The mask and its row length differ.");
  const right: AutoMovieVector3Tuple = unit(plane.right);
  const along: number = dot(plane.up, right);
  const up: AutoMovieVector3Tuple = unit([
    plane.up[0] - along * right[0],
    plane.up[1] - along * right[1],
    plane.up[2] - along * right[2],
  ]);
  const [a, b, c]: readonly AutoMovieVector3Tuple[] = [
    see(camera, right, 0),
    see(camera, up, 0),
    see(camera, plane.point, 1),
  ];
  // Rows of the inverse of the plane's homography, up to its determinant.
  const across: AutoMovieVector3Tuple = cross(b!, c!);
  const upward: AutoMovieVector3Tuple = cross(c!, a!);
  const horizon: AutoMovieVector3Tuple = cross(a!, b!);
  const determinant: number = dot(horizon, c!);
  // Below the rounding of the triple product, the plane is edge-on.
  if (
    !(Math.abs(determinant) >
    16 * Number.EPSILON * Math.hypot(...a!) * Math.hypot(...b!) * Math.hypot(...c!))
  )
    return null;
  const height: number = mask.length / width;
  const low: [number, number] = [Infinity, Infinity];
  const high: [number, number] = [-Infinity, -Infinity];
  for (let row: number = 0; row < height; ++row) {
    const start: number = row * width;
    let first: number = 0;
    while (first < width && mask[start + first] === 0) ++first;
    if (first === width) continue;
    let last: number = width - 1;
    while (mask[start + last] === 0) --last;
    if (first === 0 || last === width - 1 || row === 0 || row === height - 1)
      return null;
    // A projection keeps lines straight, so the row's outer corners bound its cells.
    for (const x of [first - 0.5, last + 0.5])
      for (const y of [row - 0.5, row + 0.5]) {
        const pixel: AutoMovieVector3Tuple = [x, y, 1];
        const depth: number = dot(horizon, pixel) / determinant;
        if (!(depth > 0)) return null;
        for (const [axis, inverse] of [across, upward].entries()) {
          const value: number = dot(inverse, pixel) / determinant / depth;
          low[axis] = Math.min(low[axis]!, value);
          high[axis] = Math.max(high[axis]!, value);
        }
      }
  }
  const extent: IPhotoMaskExtent = {
    width: high[0] - low[0],
    height: high[1] - low[1],
  };
  return extent.width > 0 && extent.height > 0 && extent.width + extent.height < Infinity
    ? extent
    : null;
}

/** Homogeneous pixel of a point (`w` 1) or a direction (`w` 0). */
function see(
  camera: IPhotoSubjectView.ICamera,
  vector: Readonly<AutoMovieVector3Tuple>,
  w: 0 | 1,
): AutoMovieVector3Tuple {
  if (camera.type === "parallel") {
    const [x, y] = AutoMovieGeometryMatrix3.apply(camera.rotation, vector);
    return [
      camera.scale * x + w * camera.offset[0],
      camera.scale * y + w * camera.offset[1],
      w,
    ];
  }
  const { rotation, translation: t } = camera.pose;
  const [x, y, z] = AutoMovieGeometryMatrix3.apply(rotation, vector);
  return AutoMovieGeometryMatrix3.apply(camera.intrinsic, [
    x + w * t[0],
    y + w * t[1],
    z + w * t[2],
  ]);
}

function dot(
  a: Readonly<AutoMovieVector3Tuple>,
  b: Readonly<AutoMovieVector3Tuple>,
): number {
  return a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
}

function cross(
  a: Readonly<AutoMovieVector3Tuple>,
  b: Readonly<AutoMovieVector3Tuple>,
): AutoMovieVector3Tuple {
  return [
    a[1] * b[2] - a[2] * b[1],
    a[2] * b[0] - a[0] * b[2],
    a[0] * b[1] - a[1] * b[0],
  ];
}

function unit(vector: Readonly<AutoMovieVector3Tuple>): AutoMovieVector3Tuple {
  const length: number = Math.hypot(...vector);
  return [vector[0] / length, vector[1] / length, vector[2] / length];
}
