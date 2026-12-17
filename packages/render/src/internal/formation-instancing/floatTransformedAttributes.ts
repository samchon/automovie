import * as THREE from "three";

/**
 * Give an owned clone Float32 vectors before its world matrix is baked in.
 *
 * A quantized (normalized integer) position holds only [-1, 1] or [0, 1]; its
 * node matrix dequantizes it. Baking that matrix into the integer storage
 * would clamp or wrap the vertices, and a half-float attribute stores raw
 * binary16 words. Each transformed vector attribute that is not already plain
 * Float32 is therefore decoded through its `getX`..`getW` accessors, which
 * convert half floats and denormalize integers, into a new Float32 attribute.
 * `getComponent` would return the raw half-float word. Plain Float32
 * attributes, interleaved or not, are kept as they are.
 *
 * @param geometry The owned clone to prepare.
 */
export function floatTransformedAttributes(
  geometry: THREE.BufferGeometry,
): void {
  for (const name of ["position", "normal", "tangent"] as const) {
    const attribute: THREE.BufferAttribute | THREE.InterleavedBufferAttribute | undefined =
      geometry.getAttribute(name);
    if (
      attribute === undefined ||
      (!attribute.normalized && attribute.array instanceof Float32Array)
    )
      continue;
    const values: Float32Array<ArrayBuffer> = new Float32Array(
      attribute.count * attribute.itemSize,
    );
    for (let vertex: number = 0; vertex < attribute.count; ++vertex)
      for (let channel: number = 0; channel < attribute.itemSize; ++channel)
        values[vertex * attribute.itemSize + channel] =
          channel === 0
            ? attribute.getX(vertex)
            : channel === 1
              ? attribute.getY(vertex)
              : channel === 2
                ? attribute.getZ(vertex)
                : attribute.getW(vertex);
    geometry.setAttribute(
      name,
      new THREE.BufferAttribute(values, attribute.itemSize),
    );
  }
}
