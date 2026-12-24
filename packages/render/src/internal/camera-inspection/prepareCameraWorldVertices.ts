import { BufferAttribute, Mesh, Vector3 } from "three";

import { PosedSkinnedMesh } from "../skeletal-pose/PosedSkinnedMesh";
import { isAutoMovieSkinnedMesh } from "../three-kinds/isAutoMovieSkinnedMesh";
import type { ICameraWorldVertexCache } from "./ICameraWorldVertexCache";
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
  shared?: (
    vertexCount?: number,
  ) => Map<number, Vector3> | ICameraWorldVertexCache,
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
  const positionAttr:
    | BufferAttribute
    | ReturnType<Mesh["geometry"]["getAttribute"]> =
    mesh.geometry.attributes.position!;
  const directPositions: ArrayLike<number> | undefined =
    skin === undefined &&
    positionAttr instanceof BufferAttribute &&
    !positionAttr.normalized &&
    positionAttr.itemSize === 3
      ? positionAttr.array
      : undefined;
  const worldElements: readonly number[] = mesh.matrixWorld.elements;
  const place: ReadWorldVertex =
    skin !== undefined
      ? (vertex: number, target: Vector3): void => {
          skin.read(vertex, target).applyMatrix4(mesh.matrixWorld);
        }
      : directPositions !== undefined
        ? (vertex: number, target: Vector3): void => {
            const o: number = vertex * 3;
            const x: number = directPositions[o]!;
            const y: number = directPositions[o + 1]!;
            const z: number = directPositions[o + 2]!;
            const e: readonly number[] = worldElements;
            const w: number =
              1 / (e[3]! * x + e[7]! * y + e[11]! * z + e[15]!);
            target.set(
              (e[0]! * x + e[4]! * y + e[8]! * z + e[12]!) * w,
              (e[1]! * x + e[5]! * y + e[9]! * z + e[13]!) * w,
              (e[2]! * x + e[6]! * y + e[10]! * z + e[14]!) * w,
            );
          }
        : read;
  const vertexCount: number = positionAttr.count;
  const cache: Map<number, Vector3> | ICameraWorldVertexCache =
    shared !== undefined
      ? shared(vertexCount)
      : {
          coords: new Float64Array(vertexCount * 3),
          seen: new Uint8Array(vertexCount),
        };
  if (cache instanceof Map) {
    return (vertex: number, target: Vector3): void => {
      let point: Vector3 | undefined = cache.get(vertex);
      if (point === undefined) {
        point = new Vector3();
        place(vertex, point);
        cache.set(vertex, point);
      }
      target.copy(point);
    };
  }
  const { coords, seen }: ICameraWorldVertexCache = cache;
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
