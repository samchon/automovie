import type { AutoMovieHumanoidBone, IAutoMovieVector3, IAutoMovieQuaternion, IAutoMovieMotionHumanPosture, IAutoMovieHumanLimbGoal } from "@automovie/interface";

import type { ISurface as IHumanSupportStepPlantsSurface } from "../../carrier-support/human-support-step-plants/ISurface";

/**
 * One effector planted on the wall: its anchor, and where its wrist and elbow
 * bend lie on the wall at a displayed face.
 */
export interface IPlanted {
  bone: AutoMovieHumanoidBone;
  index: number;
  offset: IAutoMovieVector3;
  outline: readonly IAutoMovieVector3[];
  rotation: IAutoMovieQuaternion;
  /**
   * The flat hand's finger joints; none for a foot.
   */
  shape:
    | Partial<Record<AutoMovieHumanoidBone, readonly [number, number, number]>>
    | undefined;
  /**
   * Write the effector's goal on its limb.
   */
  write: (
    limbs: IAutoMovieMotionHumanPosture["limbs"],
    goal: IAutoMovieHumanLimbGoal,
  ) => void;
  anchor: IAutoMovieVector3;
  wrist: (wall: IHumanSupportStepPlantsSurface) => IAutoMovieVector3;
  bend: (wall: IHumanSupportStepPlantsSurface) => IAutoMovieVector3;
}
