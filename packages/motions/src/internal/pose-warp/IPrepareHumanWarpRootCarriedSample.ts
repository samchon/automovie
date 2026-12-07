import type {
  IAutoMoviePose,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IPrepareHumanWarpRootCarry as ICarry } from "./IPrepareHumanWarpRootCarry";

/** The root and, when a limb rides it, the frames it stood on before moving. */
export interface IPrepareHumanWarpRootCarriedSample {
  carry: ICarry;
  position: IAutoMovieVector3;
  rotation: IAutoMovieQuaternion;
  placed?: { pose: IAutoMoviePose; bones: IAutoMovieResolvedBones };
}
