import type { AutoMovieHumanoidBone } from "@automovie/interface";

/**
 * One leg bone: its name and index, whether the hips or knee pin it, whether
 * it is the knee or the foot.
 */
export interface IHumanSwungLegLegBone {
  bone: AutoMovieHumanoidBone;
  index: number;
  pinned: boolean;
  knee: boolean;
  foot: boolean;
}
