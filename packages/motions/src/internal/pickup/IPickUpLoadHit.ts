import type {
  AutoMovieHumanoidBone,
  IAutoMovieResolvedBones,
} from "@automovie/interface";

/** The seated carrier's first observed leg contact with the rigid load. */
export interface IPickUpLoadHit {
  time: number;
  bones: IAutoMovieResolvedBones;
  bone: AutoMovieHumanoidBone;
  name: string;
  gap: number;
}
