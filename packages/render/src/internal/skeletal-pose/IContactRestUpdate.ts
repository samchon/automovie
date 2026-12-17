import type { IContactShapePatch } from "./IContactShapePatch";

/**
 * Rebase one part's bound contact, strain or corrective surface onto an
 * updated rest shape (#5154).
 *
 * Records per-instance rest positions, rest normals, transported morph target
 * deltas and patched bone rest frames without mutating the shared template.
 * The projector refreshes lazily on the next `applyPose`, reusing the
 * template's pre-sampled HRBF voxel grids through closed-form bone-local
 * scaling and rigid transport rather than re-baking HRBF fields during a drag.
 */
export interface IContactRestUpdate {
  (patch: IContactShapePatch): void;
}
