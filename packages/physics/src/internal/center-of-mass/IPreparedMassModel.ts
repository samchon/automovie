import type {
  AutoMovieHumanoidBone,
  IAutoMovieResolveCenterOfMass,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMoviePhysicsMomentumOperations as Momentum } from "../../operations/AutoMoviePhysicsMomentumOperations";

export interface IPreparedMassModel {
  /** The record's kind. */
  readonly type: "prepared-mass-model";

  /** The admitted copy of the model. */
  readonly model: IAutoMovieResolveCenterOfMass.IModel;

  /**
   * The segment-bearing bones of this model, each once in segment order, for
   * demand-driven FK. Ancestors remain the FK owner's responsibility, and no
   * segment is filtered by size or mass.
   */
  readonly bones: readonly AutoMovieHumanoidBone[];

  /**
   * Read fresh rigid parts and their ordered mass-weighted centre in the
   * supplied bones' common frame. A mass point follows its bone's position and
   * unit rotation, its principal frame is the bone's rotation times the fixed
   * local axes, and the ordered mass mean gives the centre. A missing bone
   * throws.
   */
  readonly pose: (
    bones: IAutoMovieResolvedBones,
  ) => Momentum.IPosedBody;

  /**
   * The centre in the actual bones' common frame, metres: the same segmental
   * mass mean and point transform as the pose, without principal frames or
   * rigid-part records. A missing bone throws.
   */
  readonly place: (bones: IAutoMovieResolvedBones) => IAutoMovieVector3;
}
