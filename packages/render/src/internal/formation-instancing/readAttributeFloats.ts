import type * as THREE from "three";

import { readAttributeChannel } from "./readAttributeChannel";

/** Read all numbers of an attribute, decoded and packed vertex by vertex. */
export function readAttributeFloats(
  attribute: THREE.BufferAttribute | THREE.InterleavedBufferAttribute,
): Float32Array<ArrayBuffer> {
  const size: number = attribute.itemSize;
  const values: Float32Array<ArrayBuffer> = new Float32Array(
    attribute.count * size,
  );
  for (let at: number = 0; at < values.length; ++at)
    values[at] =
      readAttributeChannel(attribute, Math.floor(at / size), at % size);
  return values;
}
