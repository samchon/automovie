import type {
  IAutoMovieMotionHumanBody,
  IAutoMoviePhysicalProfile,
  IAutoMovieResolvedBones,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

/*
 * A performer a window simulates, with what the window reads of the performer
 * once: the displayed bones at each step, the profile they are solved with and
 * the targets in it.
 */
export interface IHumanSimulationMember {
  /* The performer, the simulated body's id. */
  subject: string;

  /* The performer's body. */
  body: IAutoMovieMotionHumanBody;

  /* The displayed bones, by step. */
  bones: readonly IAutoMovieResolvedBones[];

  /*
   * The profile the window solves: the body's with its welds applied
   * (weldHumanSimulationProfile).
   */
  profile: IAutoMoviePhysicalProfile;

  /*
   * By the profile's segment, then its collider, the index of the welded bone
   * the collider came from, -1 for the segment's own.
   */
  riders: readonly (readonly number[])[];

  /* The world segment frames the solver tracks, by step. */
  targets: Record<string, IAutoMovieRigidTransform>[];
}
