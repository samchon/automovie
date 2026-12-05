import * as THREE from "three";
import { AutoMovieRenderThreeKind } from "../../scene/AutoMovieRenderThreeKind";

/**
 * An attribute's version; an interleaved one reports its buffer's.
 */
export function readSkinAttributeVersion(
  attribute: THREE.BufferAttribute | THREE.InterleavedBufferAttribute,
): number {
  return AutoMovieRenderThreeKind.isInterleavedBufferAttribute(attribute)
    ? attribute.data.version
    : attribute.version;
}
