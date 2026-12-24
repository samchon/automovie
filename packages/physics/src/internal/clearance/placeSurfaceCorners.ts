import { AutoMovieGeometryQuaternion } from "@automovie/geometry";
import type {
  IAutoMovieRigSolidMesh,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * Write the corners of all triangles in the frame of the link, nine numbers each. A
 * triangle without an area has no side and is left out: its edges belong to its
 * neighbours too.
 */
export function placeSurfaceCorners(
  { transform, positions, indices }: IAutoMovieRigSolidMesh,
): Float64Array {
  const { position, rotation } = transform;
  const placed: Float64Array = new Float64Array(positions.length);
  for (let at: number = 0; at < positions.length; at += 3) {
    const turned: IAutoMovieVector3 = AutoMovieGeometryQuaternion.rotateVector(
      rotation,
      {
        x: positions[at]!,
        y: positions[at + 1]!,
        z: positions[at + 2]!,
      },
    );
    placed[at] = position.x + turned.x;
    placed[at + 1] = position.y + turned.y;
    placed[at + 2] = position.z + turned.z;
  }
  const corners: Float64Array = new Float64Array(3 * indices.length);
  let size: number = 0;
  for (let at: number = 0; at < indices.length; at += 3) {
    for (let corner: number = 0; corner < 3; ++corner)
      for (let axis: number = 0; axis < 3; ++axis)
        corners[size +
          3 * corner +
          axis] =
          placed[3 * indices[at +
          corner]! +
          axis]!;
    const bx: number = corners[size +
      3]! -
      corners[size]!, by: number = corners[size +
      4]! -
      corners[size +
      1]!, bz: number = corners[size +
      5]! -
      corners[size +
      2]!;
    const cx: number = corners[size +
      6]! -
      corners[size]!, cy: number = corners[size +
      7]! -
      corners[size +
      1]!, cz: number = corners[size +
      8]! -
      corners[size +
      2]!;
    if (by * cz !== bz * cy || bz * cx !== bx * cz || bx * cy !== by * cx)
      size += 9;
  }
  return corners.slice(0, size);
}
