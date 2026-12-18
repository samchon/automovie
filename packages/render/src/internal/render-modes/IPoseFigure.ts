import type { AutoMovieHumanoidBone } from "@automovie/interface";
import type * as THREE from "three";

/**
 * One drawn figure for the pose pass: its humanoid joints in world metres and
 * the handedness of the placement they were read through.
 */
export interface IPoseFigure {
  /** The needed bones' world positions keyed by humanoid name. */
  readonly bones: ReadonlyMap<AutoMovieHumanoidBone, THREE.Vector3>;

  /**
   * `1` when the head's world placement is a proper transform, `-1` when it
   * mirrors the figure (a negative determinant), as a floor reflection does.
   * A body's left, up and forward are right-handed; a mirrored body's are
   * left-handed.
   */
  readonly handedness: 1 | -1;

  /**
   * Inspection paths of the skinned meshes this figure's skeleton deforms,
   * which name it in a landmark binding. Absent for a figure without a skin.
   */
  readonly skins?: ReadonlySet<string>;
}
