import type { BufferAttribute, Mesh, Vector3 } from "three";

import type { ReadWorldVertex } from "./ReadWorldVertex";
import { STOCK_ATTRIBUTE_X } from "./STOCK_ATTRIBUTE_X";
import { prepareCameraWorldVertices } from "./prepareCameraWorldVertices";

/**
 * Read the world corners of a mesh's drawn triangles, each named by the place of
 * its first corner in the drawn order. Nothing is read or shared before the
 * first triangle.
 */
export function prepareCameraTriangles(
  mesh: Mesh,
  shareVertices?: Parameters<typeof prepareCameraWorldVertices>[2],
): (first: number, corners: readonly [Vector3, Vector3, Vector3]) => void {
  const index: BufferAttribute | null = mesh.geometry.index;
  const direct: ArrayLike<number> | null =
    index !== null &&
    index.getX === STOCK_ATTRIBUTE_X &&
    Object.getOwnPropertyDescriptor(index, "array")?.get === undefined
      ? index.array
      : null;
  let read: ReadWorldVertex | undefined;
  return (first, corners): void => {
    read ??= prepareCameraWorldVertices(mesh, index, shareVertices);
    for (let k: number = 0; k < 3; ++k) {
      const place: number = first + k;
      read(
        direct !== null ? direct[place]! : (index?.getX(place) ?? place),
        corners[k]!,
      );
    }
  };
}
