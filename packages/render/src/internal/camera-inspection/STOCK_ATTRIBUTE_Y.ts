import { BufferAttribute } from "three";

/**
 * Three's own `BufferAttribute.getY`, against which an overridden reader is
 * detected.
 */
export const STOCK_ATTRIBUTE_Y: BufferAttribute["getY"] =
  BufferAttribute.prototype.getY;
