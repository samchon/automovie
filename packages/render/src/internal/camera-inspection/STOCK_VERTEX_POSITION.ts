import { Mesh } from "three";

/**
 * Three's own `Mesh.getVertexPosition`, against which an overridden reader is
 * detected.
 */
export const STOCK_VERTEX_POSITION: Mesh["getVertexPosition"] =
  Mesh.prototype.getVertexPosition;
