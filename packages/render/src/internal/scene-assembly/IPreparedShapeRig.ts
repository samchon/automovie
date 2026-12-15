import type {
  AutoMovieHumanoidBone,
  AutoMovieSkinHelperBone,
  IAutoMovieRestFrame,
  IAutoMovieSkeleton,
} from "@automovie/interface";
import type * as THREE from "three";

import type { IAutoMovieRenderRollHelper } from "../../scene/animation/IAutoMovieRenderRollHelper";

/**
 * The rig-side inputs one instance's rest-shape update needs: its live bones,
 * helper frames and skin skeletons, the skeleton definition they were built
 * from, and the entry that rebinds the pose writer over a patched definition
 * (#5154).
 */
export interface IPreparedShapeRig {
  /** The skeleton definition the instance was built from. */
  readonly skeleton: IAutoMovieSkeleton;

  /** The instance's live humanoid bones by name. */
  readonly bones: ReadonlyMap<AutoMovieHumanoidBone, THREE.Bone>;

  /** The instance's helper frames by helper bone name. */
  readonly frames: ReadonlyMap<AutoMovieSkinHelperBone, THREE.Object3D>;

  /** The instance's roll helper bones with their specifications. */
  readonly rollHelpers: readonly IAutoMovieRenderRollHelper[];

  /**
   * The skin skeletons whose inverse binds follow bone rest frames. Part
   * skins bind explicit inverse binds no bone rest frame moves, so they are
   * never among these.
   */
  readonly skeletons: readonly THREE.Skeleton[];

  /**
   * Rebind the pose writer over a patched skeleton definition and optional
   * updated clinical rest frames, so resolved joint centres and helper frames
   * follow the new rest translations and proportions.
   */
  rebind(
    skeleton: IAutoMovieSkeleton,
    restFrames?: Readonly<
      Partial<Record<AutoMovieHumanoidBone, IAutoMovieRestFrame>>
    >,
  ): void;
}
