import type {
  AutoMovieHumanoidBone,
  IAutoMovieRestFrame,
  IAutoMovieTransform,
} from "@automovie/interface";

import type { IAutoMovieRenderShapeDiagnostics } from "../inspection/IAutoMovieRenderShapeDiagnostics";
import type { IAutoMovieRenderShapeMorphDelta } from "../skeletal/IAutoMovieRenderShapeMorphDelta";

/**
 * One in-place rest-shape update of an
 * {@link IAutoMovieRenderModelInstance}, as a parametric human editor applies
 * while a slider drags (#5154).
 *
 * Vertex connectivity, skin indices and weights, UVs and the list of morph
 * targets stay fixed; rest positions, rest normals, bone rest frames,
 * clinical rest frames and optional tangent-frame transported morph deltas
 * update in place. The first update detaches each rewritten piece from the
 * shared template geometry (and its mutable CSR morph delta textures when
 * `morphDeltas` is supplied), so sibling instances keep the prepared
 * template's shape. Later updates overwrite those owned buffers in place with
 * `DynamicDrawUsage` and zero GPU allocations.
 *
 * Contact and strain projectors refresh lazily on the next `applyPose` from
 * the instance's updated rest positions, rest normals, transported morph
 * deltas and patched bone rest transforms without mutating the shared
 * template. Implicit contact reuses the template's pre-sampled HRBF voxel
 * grids through closed-form bone-local scaling and rigid carrier transport
 * rather than re-baking HRBF fields during a drag; an exact HRBF re-bake
 * belongs to the commit-time path of #5150.
 */
export interface IAutoMovieRenderShapeUpdate {
  /**
   * New rest vertex positions by part id, flat `[x,y,z,...]` in the part's
   * source mesh vertex order. Each piece scatters them through its
   * `automovieSourceVertices` indirection, so every morph-region and contact
   * copy of a source vertex receives the same position. A part without the
   * indirection reads them in drawn vertex order. Each entry's length must be
   * three times the source vertex count.
   */
  readonly positions?: ReadonlyMap<string, ArrayLike<number>>;

  /**
   * New rest vertex normals by part id, in the same order as `positions`.
   * Omitted entries recompute area-weighted normals over the part's triangle
   * topology, the same weighting `three.js` gives an indexed geometry, so
   * vertices duplicated at piece seams stay seamless. Every key must also
   * appear in `positions`.
   */
  readonly normals?: ReadonlyMap<string, ArrayLike<number>>;

  /**
   * New rest local transforms by humanoid bone. A listed bone's rest
   * translation persists on its live bone and every skeleton binding it
   * refreshes its inverse binds, the stretch conjugation of helper bones
   * included; rest scale stays ignored, as the rig convention pins. The pose
   * writer rebinds over the patched skeleton definition so resolved joint
   * centres follow the new rests, while the live articulation and expression
   * weights carry over until the next `applyPose`. Bones not listed keep
   * their built rest frames.
   */
  readonly restTransforms?: Partial<
    Record<AutoMovieHumanoidBone, IAutoMovieTransform>
  >;

  /**
   * Optional updated clinical rest frames (e.g. neutral arm abduction or elbow
   * flexion offsets derived from new limb proportions) forwarded to the
   * rebound pose writer.
   */
  readonly restFrames?: Readonly<
    Partial<Record<AutoMovieHumanoidBone, IAutoMovieRestFrame>>
  >;

  /**
   * Optional tangent-frame transported morph target deltas by part id. On
   * first use each morphed piece detaches an instance-owned CSR sparse morph
   * layout sharing immutable offset tables with the template and owning only
   * mutable delta entry textures; repeated updates overwrite those entry
   * buffers in place with zero GPU allocations. A target may begin to move any
   * vertex of its part: the layouts of the pieces that hold it are then built
   * again and the earlier ones released.
   */
  readonly morphDeltas?: ReadonlyMap<
    string,
    readonly IAutoMovieRenderShapeMorphDelta[]
  >;

  /**
   * Optional deterministic diagnostic sink receiving per-call work and GPU
   * upload byte counters for this `applyShape` call (#5149, #5154). When
   * omitted, `applyShape` performs zero extra allocations or diagnostic
   * accounting.
   */
  readonly onDiagnostics?: (
    diagnostics: IAutoMovieRenderShapeDiagnostics,
  ) => void;
}
