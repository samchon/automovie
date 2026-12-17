import type {
  IAutoMoviePose,
  IAutoMovieResolvedBone,
} from "@automovie/interface";

import type { IAutoMovieRenderModelInstance } from "../../scene/mesh/IAutoMovieRenderModelInstance";

/** Bind one shared mesh projector to a pose reader. */
export interface IContactBinding {
  (): (
    pose: IAutoMoviePose,
    resolved: readonly IAutoMovieResolvedBone[],
    onContact?: Parameters<IAutoMovieRenderModelInstance["applyPose"]>[1],
  ) => void;
}
