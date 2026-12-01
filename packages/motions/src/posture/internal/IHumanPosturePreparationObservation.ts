import type { AutoMovieHumanoidBone, IAutoMovieResolvedBone } from "@automovie/interface";

/*
 * Independent observations of one canonical preparation source.
 */
export interface IHumanPosturePreparationObservation {
  /*
   * Canonical bone at each flat clinical slot, in the source joint order.
   */
  names: readonly AutoMovieHumanoidBone[];
  /*
   * Three exact nullable clinical-degree coordinates per ordered bone.
   */
  values: readonly (number | null)[];
  /*
   * Fresh demanded FK under this preparation's canonical rig and pose.
   */
  bones: ReadonlyMap<AutoMovieHumanoidBone, IAutoMovieResolvedBone>;
}
