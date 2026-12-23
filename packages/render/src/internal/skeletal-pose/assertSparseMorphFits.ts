import type * as THREE from "three";

import type { ISparseMorphLayout } from "../scene-assembly/ISparseMorphLayout";
import { readSparseMorphLayout } from "../scene-assembly/readSparseMorphLayout";

/**
 * Refuse a morph region whose tables are larger than the device's textures.
 *
 * WebGL2 promises a side of 2,048 texels, which holds four million entries.
 *
 * @throws When a table's side is above the device's limit, with both numbers.
 */
export function assertSparseMorphFits(
  renderer: THREE.WebGLRenderer,
  geometry: THREE.BufferGeometry,
): void {
  const layout: ISparseMorphLayout | undefined =
    readSparseMorphLayout(geometry);
  const limit: number | undefined = renderer.capabilities?.maxTextureSize;
  if (layout === undefined || limit === undefined) return;
  // Every table is about square and its width is the longer side.
  const side: number = Math.max(
    layout.posOffsetSize.x,
    layout.posEntrySize.x,
    layout.normOffsetSize?.x ?? 0,
    layout.normEntrySize?.x ?? 0,
  );
  if (side > limit)
    throw new Error(
      `A morph region of ${layout.vertexCount} vertices and ${layout.targetCount} targets needs a texture ${side} texels wide, and this device allows ${limit}. Split the region.`,
    );
}
