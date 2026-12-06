import { BufferGeometry } from "three";

/**
 * Three's own `BufferGeometry.getAttribute`, against which an overridden reader
 * is detected.
 */
export const STOCK_ATTRIBUTE: BufferGeometry["getAttribute"] =
  BufferGeometry.prototype.getAttribute;
