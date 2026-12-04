import { BufferAttribute, BufferGeometry, Mesh, Vector3 } from "three";

import { AutoMovieRenderSkinnedMesh } from "../../scene/AutoMovieRenderSkinnedMesh";
import { AutoMovieRenderThreeKind } from "../../scene/AutoMovieRenderThreeKind";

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
    typeof AutoMovieRenderSkinnedMesh.prepareCollisionVertices
  > = AutoMovieRenderThreeKind.isAutoMovieSkinnedMesh(mesh)
    ? AutoMovieRenderSkinnedMesh.prepareCollisionVertices(mesh)
    : undefined;
  if (skin === undefined && !hasStockPositions(mesh)) return read;
  const place: ReadWorldVertex =
    skin === undefined
      ? read
      : (vertex: number, target: Vector3): void => {
          skin.read(vertex, target).applyMatrix4(mesh.matrixWorld);
        };
  const placed: Map<number, Vector3> = shared?.() ?? new Map();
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

/** A custom vertex or position reader still runs at each submitted corner. */
function hasStockPositions(mesh: Mesh): boolean {
  if (
    Object.getPrototypeOf(mesh) !== Mesh.prototype ||
    Object.getOwnPropertyDescriptor(mesh, "getVertexPosition") !== undefined ||
    mesh.getVertexPosition !== STOCK_VERTEX_POSITION ||
    mesh.geometry.getAttribute !== STOCK_ATTRIBUTE ||
    mesh.geometry.morphAttributes.position?.length
  )
    return false;
  const position: BufferGeometry["attributes"]["position"] =
    mesh.geometry.attributes.position;
  return (
    position.getX === STOCK_ATTRIBUTE_X &&
    position.getY === STOCK_ATTRIBUTE_Y &&
    position.getZ === STOCK_ATTRIBUTE_Z &&
    Object.getOwnPropertyDescriptor(position, "array")?.get === undefined
  );
}

type ReadWorldVertex = (vertex: number, target: Vector3) => void;

const STOCK_VERTEX_POSITION: Mesh["getVertexPosition"] =
  Mesh.prototype.getVertexPosition;
const STOCK_ATTRIBUTE: BufferGeometry["getAttribute"] =
  BufferGeometry.prototype.getAttribute;
const STOCK_ATTRIBUTE_X: BufferAttribute["getX"] =
  BufferAttribute.prototype.getX;
const STOCK_ATTRIBUTE_Y: BufferAttribute["getY"] =
  BufferAttribute.prototype.getY;
const STOCK_ATTRIBUTE_Z: BufferAttribute["getZ"] =
  BufferAttribute.prototype.getZ;
