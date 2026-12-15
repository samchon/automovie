import { BufferGeometry, Mesh } from "three";

import { hasGeometryMorphTargets } from "../scene-assembly/hasGeometryMorphTargets";
import { STOCK_ATTRIBUTE } from "./STOCK_ATTRIBUTE";
import { STOCK_ATTRIBUTE_X } from "./STOCK_ATTRIBUTE_X";
import { STOCK_ATTRIBUTE_Y } from "./STOCK_ATTRIBUTE_Y";
import { STOCK_ATTRIBUTE_Z } from "./STOCK_ATTRIBUTE_Z";
import { STOCK_VERTEX_POSITION } from "./STOCK_VERTEX_POSITION";

/** A custom vertex or position reader still runs at each submitted corner. */
export function hasStockPositions(mesh: Mesh): boolean {
  if (
    Object.getPrototypeOf(mesh) !== Mesh.prototype ||
    Object.getOwnPropertyDescriptor(mesh, "getVertexPosition") !== undefined ||
    mesh.getVertexPosition !== STOCK_VERTEX_POSITION ||
    mesh.geometry.getAttribute !== STOCK_ATTRIBUTE ||
    hasGeometryMorphTargets(mesh.geometry)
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
