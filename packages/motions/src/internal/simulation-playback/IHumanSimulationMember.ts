import type {
  IAutoMovieMotionHumanBody,
  IAutoMoviePhysicalProfile,
  IAutoMovieResolvedBones,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

/** A simulated performer, its solver targets and its sampled impulse sites. */
export interface IHumanSimulationMember {
  /** The performer, the simulated body's id. */
  subject: string;

  /** The performer's body. */
  body: IAutoMovieMotionHumanBody;

  /** Displayed site bones at the sample that opens each impulse step. */
  impulseFrames: readonly (IAutoMovieResolvedBones | undefined)[];

  /**
   * The profile the window solves: the body's with its welds applied
   * (weldHumanSimulationProfile).
   */
  profile: IAutoMoviePhysicalProfile;

  /**
   * By the profile's segment, then its collider, the index of the welded bone
   * the collider came from, -1 for the segment's own.
   */
  riders: readonly (readonly number[])[];

  /** The world segment frames the solver tracks, by step. */
  targets: Record<string, IAutoMovieRigidTransform>[];
}
