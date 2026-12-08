import { BufferAttribute } from "three";

/**
 * Three's own `BufferAttribute.getX`, against which an overridden reader is
 * detected.
 */
export const STOCK_ATTRIBUTE_X: BufferAttribute["getX"] =
  BufferAttribute.prototype.getX;
