import * as THREE from "three";
import { AutoMovieRenderThreeKind } from "../../scene/AutoMovieRenderThreeKind";

/**
 * The backing array of a tightly packed, unnormalized attribute of `size`
 * components, else null so the caller reads through Three's accessors.
 */
export function readPackedSkinAttribute(
  attribute: THREE.BufferAttribute | THREE.InterleavedBufferAttribute,
  size: number,
): THREE.TypedArray | null {
  return AutoMovieRenderThreeKind.isBufferAttribute(attribute) &&
    !attribute.normalized &&
    attribute.itemSize === size
    ? attribute.array
    : null;
}
