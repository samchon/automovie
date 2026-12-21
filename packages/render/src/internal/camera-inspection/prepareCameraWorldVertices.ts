import { BufferAttribute, Mesh, Vector3 } from "three";

import { PosedSkinnedMesh } from "../skeletal-pose/PosedSkinnedMesh";
import { isAutoMovieSkinnedMesh } from "../three-kinds/isAutoMovieSkinnedMesh";
import type { ReadWorldVertex } from "./ReadWorldVertex";
import { STOCK_ATTRIBUTE_X } from "./STOCK_ATTRIBUTE_X";
import { hasStockPositions } from "./hasStockPositions";

/**
 * Read only touched indices of an admitted stock mesh.
 *
 * Share world points only for the same mesh at one settled placement.
 */
export function prepareCameraWorldVertices(
  mesh: Mesh,
  index: BufferAttribute | null,
  shared?: () => Map<number, Vector3>,
): ReadWorldVertex {
  function read(vertex: number, target: Vector3): void {
    mesh.getVertexPosition(vertex, target).applyMatrix4(mesh.matrixWorld);
  }
  if (
    index === null ||
    index.getX !== STOCK_ATTRIBUTE_X ||
    Object.getOwnPropertyDescriptor(index, "array")?.get !== undefined ||
    Object.getOwnPropertyDescriptor(mesh, "geometry")?.get !== undefined ||
    Object.getOwnPropertyDescriptor(mesh, "matrixWorld")?.get !== undefined
  )
    return read;

  const skin: ReturnType<
    typeof PosedSkinnedMesh.prepareCollisionVertices
  > = isAutoMovieSkinnedMesh(mesh)
    ? PosedSkinnedMesh.prepareCollisionVertices(mesh)
    : undefined;
  if (skin === undefined && !hasStockPositions(mesh)) return read;
  const place: ReadWorldVertex =
    skin === undefined
      ? read
      : (vertex: number, target: Vector3): void => {
          skin.read(vertex, target).applyMatrix4(mesh.matrixWorld);
        };
  if (shared !== undefined) {
    const placed: Map<number, Vector3> = shared();
    return (vertex: number, target: Vector3): void => {
      let point: Vector3 | undefined = placed.get(vertex);
      if (point === undefined) {
        point = new Vector3();
        place(vertex, point);
        placed.set(vertex, point);
      }
      target.copy(point);
    };
  }
  const vertexCount: number = mesh.geometry.attributes.position!.count;
  const coords: Float64Array = new Float64Array(vertexCount * 3);
  const seen: Uint8Array = new Uint8Array(vertexCount);
  return (vertex: number, target: Vector3): void => {
    const o: number = vertex * 3;
    if (seen[vertex] === 0) {
      place(vertex, target);
      coords[o] = target.x;
      coords[o + 1] = target.y;
      coords[o + 2] = target.z;
      seen[vertex] = 1;
      return;
    }
    target.set(coords[o]!, coords[o + 1]!, coords[o + 2]!);
  };
}
