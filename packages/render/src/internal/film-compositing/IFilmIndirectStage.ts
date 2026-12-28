import type * as THREE from "three";

import type { IVertexDeformation } from "../vertex-deformation/IVertexDeformation";
import type { IFilmIndirectTargets } from "./IFilmIndirectTargets";
import type { IFilmProbeBake } from "./IFilmProbeBake";

/**
 * The indirect light of a directly rendered film's beauty pass: the programs,
 * targets, last probe bake and shared uniforms that measure a film's shading
 * at one second for the lit materials of a scene.
 *
 * {@link createFilmIndirectStage} opens one, {@link drawFilmIndirectStage}
 * measures a second's shading around its beauty pass and
 * {@link disposeFilmIndirectStage} releases it.
 */
export interface IFilmIndirectStage {
  /**
   * The prepass, raw and blurred visibility targets at the last occlusion
   * raster; null until a draw asks for occlusion.
   */
  targets: IFilmIndirectTargets | null;

  /** The last probe bake and its texture; null until a draw asks for probes. */
  probes: IFilmProbeBake | null;

  /** The visibility raster, shared by the patched materials' uniform. */
  readonly filmResolution: THREE.Vector2;

  /** The probe grid's minimum corner, shared by its uniform. */
  readonly probeMin: THREE.Vector3;

  /** The probe grid's counts, shared by its uniform. */
  readonly probeCounts: THREE.Vector3;

  /** The horizon search's projection, shared by its uniform. */
  readonly projection: THREE.Matrix4;

  /** The horizon search's inverse projection, shared by its uniform. */
  readonly inverseProjection: THREE.Matrix4;

  /** The horizon search's raster, shared by its uniform. */
  readonly resolution: THREE.Vector2;

  /** The blur's inverse projection, shared by its uniform. */
  readonly blurInverseProjection: THREE.Matrix4;

  /** The blur's raster, shared by its uniform. */
  readonly blurResolution: THREE.Vector2;

  /** Raster pixels per side of the block that one search stands for, shared by both programs. */
  readonly block: THREE.IUniform<number>;

  /** The texel of each block that is searched, shared by both programs. */
  readonly cell: THREE.Vector2;

  /**
   * The uniforms the patched materials read: the visibility texture and its
   * raster, the probe texture with the grid's minimum corner, spacing and
   * counts, and the two switches, which are 1 only during `beauty`.
   */
  readonly uniforms: Record<string, THREE.IUniform>;

  /** The double-sided view-space normal material of the occlusion prepass. */
  readonly normal: THREE.MeshNormalMaterial;

  /** Lazily created invisible material reused for blended non-depth-writing meshes. */
  omitted: THREE.MeshNormalMaterial | null;

  /**
   * Cached view-space normal materials with a mesh's vertex deformations,
   * keyed by those deformations, mask layout and concurrent slot.
   * Retain the last two layer bindings. Equal shutter samples within a layer
   * share a binding, while any change in membership starts a new one.
   * Incomplete preparation releases all partially rebound materials.
   */
  readonly normalVariants: Map<string, THREE.MeshNormalMaterial>;

  /** Per-stage vertex deformation identity table keying `normalVariants`. */
  readonly deformationIds: Map<IVertexDeformation, number>;

  /** The last layer binding, used to retire variants absent twice in a row. */
  lastNormalVariants: Set<THREE.MeshNormalMaterial>;

  /** The horizon search program. */
  readonly occlusion: THREE.RawShaderMaterial;

  /** The 4 × 4 blur program over the horizon search's visibility. */
  readonly blur: THREE.RawShaderMaterial;

  /** The full-frame quad each pass draws with its program. */
  readonly quad: THREE.Mesh<THREE.PlaneGeometry, THREE.RawShaderMaterial>;

  /** The scene holding only the quad. */
  readonly frame: THREE.Scene;

  /** A camera the quad's clip-space vertices ignore; `render` needs one. */
  readonly camera: THREE.OrthographicCamera;
}
