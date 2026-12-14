import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanResolveHumanPosture,
  IAutoMovieResolvedBones,
} from "@automovie/interface";

import type { prepareSupportHeldFrames } from "../body-kinematics/prepareSupportHeldFrames";
import type { IPrepareSupportHeldFramesHeldFrames } from "../locomotion/IPrepareSupportHeldFramesHeldFrames";
import type { IPrepareSupportHeldLegsReader } from "../locomotion/IPrepareSupportHeldLegsReader";
import type { PrepareSupportIntervalMaterial } from "../locomotion/PrepareSupportIntervalMaterial";
import type { Floor } from "./Floor";
import type { ISupportPinFloor } from "./ISupportPinFloor";
import type { SupportContactForm } from "./SupportContactForm";

/**
 * What the intervals of a plan share.
 */
export interface IShared {
  /**
   * The joint blend between the interval's two keys.
   */
  blend: (w: number) => IAutoMovieMotionHumanPosture;

  /**
   * The floor bound.
   */
  floor: Floor;

  /**
   * A posture whose hip the raised feet's reach limits.
   */
  lower: (
    posture: IAutoMovieMotionHumanPosture,
  ) => IAutoMovieMotionHumanPosture;
  bind: PrepareSupportIntervalMaterial | undefined;
  framesOf: ReturnType<typeof prepareSupportHeldFrames>;
  legsOf: (frames: readonly IPrepareSupportHeldFramesHeldFrames[]) => IPrepareSupportHeldLegsReader | null;
  form?: SupportContactForm;
  minima?: (bones: IAutoMovieResolvedBones) => number[];
  posedByBone?: Map<
    AutoMovieHumanoidBone,
    (
      posture: IAutoMovieMotionHumanPosture,
      projection?: IAutoMovieMotionHumanPosture.Projection,
    ) => IAutoMovieResolvedBones
  >;
  /** Lightweight hip-joint FK reader for closed-form knee-clearance gating. */
  hipBones?: (
    posture: IAutoMovieMotionHumanPosture,
    projection?: IAutoMovieMotionHumanPosture.Projection,
  ) => IAutoMovieResolvedBones;
  /** Plan-local endpoint `pinFloor` cache keyed by pin/aim signature and posture. */
  pinFloorCache?: Map<string, Map<IAutoMovieMotionHumanPosture, ISupportPinFloor>>;
  /** Plan-local per-reader deduplication of held-leg endpoint lowest readings. */
  legLowest?: WeakMap<
    IPrepareSupportHeldLegsReader,
    Map<IAutoMovieMotionHumanPosture, number>
  >;
  /** Plan-local per-reader deduplication of held-leg endpoint swivel seeds. */
  legSeeds?: WeakMap<
    IPrepareSupportHeldLegsReader,
    Map<
      IAutoMovieMotionHumanPosture,
      IAutoMovieMotionHumanResolveHumanPosture.INear
    >
  >;
}
