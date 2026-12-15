import {
  BufferAttribute,
  InterleavedBufferAttribute,
  Material,
  Mesh,
} from "three";

import { isMaterial } from "../three-kinds/isMaterial";
import type { IDrawnMaterialRange } from "./IDrawnMaterialRange";

/**
 * List the index ranges Three draws for a mesh, each with its visible material.
 *
 * A single-material mesh draws its draw range when the material is visible. A
 * multi-material mesh draws only its geometry groups, each clipped to the draw
 * range and skipped when its material is missing or hidden.
 *
 * @param mesh A mesh with a `position` attribute.
 * @returns Ranges of indices, or of vertices for a non-indexed geometry, in
 *   group order; empty when nothing is drawn.
 */
export function readDrawnRanges(
  mesh: Mesh,
): IDrawnMaterialRange[] {
  const position: BufferAttribute | InterleavedBufferAttribute =
    mesh.geometry.getAttribute("position");
  const total: number = mesh.geometry.index?.count ?? position.count;
  // WebGLRenderer.renderBufferDirect clips both ends of the original interval.
  const { start: first, count } = mesh.geometry.drawRange;
  const start: number = Math.max(0, first);
  const end: number = Math.min(total, first + count);
  const material: Material | Material[] = mesh.material;
  if (isMaterial(material))
    return material.visible && start < end ? [{ start, end, material }] : [];

  // Three draws a multi-material mesh only through its groups.
  const ranges: IDrawnMaterialRange[] = [];
  for (const group of mesh.geometry.groups) {
    const chosen: Material | undefined = material[group.materialIndex ?? 0];
    const from: number = Math.max(start, group.start);
    const to: number = Math.min(end, group.start + group.count);
    if (chosen !== undefined && chosen.visible && from < to)
      ranges.push({ start: from, end: to, material: chosen });
  }
  return ranges;
}
