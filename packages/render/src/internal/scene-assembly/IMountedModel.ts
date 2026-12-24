import type {
  AutoMovieHumanoidBone,
  AutoMovieSkinHelperBone,
} from "@automovie/interface";
import * as THREE from "three";

import type { IAutoMovieRenderRollHelper } from "../../scene/animation/IAutoMovieRenderRollHelper";
import type { IAutoMovieRenderModelObject } from "../../scene/mesh/IAutoMovieRenderModelObject";
import type { IPreparedShapePart } from "./IPreparedShapePart";

/** One copy of a model, with what a later edit of its shape needs. */
export interface IMountedModel {
  readonly built: IAutoMovieRenderModelObject;
  readonly bones: Map<AutoMovieHumanoidBone, THREE.Bone>;
  readonly skeletonHelpers: Map<AutoMovieSkinHelperBone, THREE.Bone>;
  readonly rollHelpers: IAutoMovieRenderRollHelper[];
  readonly skeletons: THREE.Skeleton[];
  readonly shapeParts: Map<string, IPreparedShapePart>;
}
