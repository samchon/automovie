import type { IAutoMovieRenderFormationClip } from "../../scene/formation/IAutoMovieRenderFormationClip";
import type { IPlacedDeformation } from "../vertex-deformation/IPlacedDeformation";

/** The one deformation of each cycle, shared by every mesh and pass. */
export const FORMATION_CYCLE_DEFORMATIONS: WeakMap<
  IAutoMovieRenderFormationClip,
  IPlacedDeformation
> = new WeakMap();
