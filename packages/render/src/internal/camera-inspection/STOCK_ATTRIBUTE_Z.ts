import { BufferAttribute } from "three";

/**
 * Three's own `BufferAttribute.getZ`, against which an overridden reader is
 * detected.
 */
export const STOCK_ATTRIBUTE_Z: BufferAttribute["getZ"] =
  BufferAttribute.prototype.getZ;
