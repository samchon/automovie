import type {
  AutoMovieHumanoidBone,
  IAutoMovieTransform,
} from "@automovie/interface";

/**
 * One in-place rest-shape update of an
 * {@link IAutoMovieRenderModelInstance}, as a parametric human editor applies
 * while a slider drags (#5154).
 *
 * Vertex connectivity, skin indices and weights, UVs and morph target deltas
 * stay fixed; only rest positions, rest normals and bone rest frames move.
 * The update detaches the instance's pieces from the shared template geometry
 * on first use and rewrites their position and normal buffers in place, so
 * sibling instances keep the prepared template's shape. Both buffers take
 * `DynamicDrawUsage` for repeated `bufferSubData` uploads.
 *
 * Morph target deltas are relative to the rest shape and are not transported;
 * a slider that reshapes vertices a live expression moves must rewrite those
 * deltas through its own transport before they stay calibrated. Contact
 * projection keeps the prepared rest-surface factory of the template during a
 * drag (the bone-local approximation the issue admits) while its position and
 * normal write bases rebase onto the new rest; an exact contact re-bake is the
 * commit-time path of #5150.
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
}
