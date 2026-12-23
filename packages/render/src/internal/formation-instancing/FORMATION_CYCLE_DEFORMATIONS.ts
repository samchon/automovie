import type { IAutoMovieRenderFormationCycle } from "../../scene/formation/IAutoMovieRenderFormationCycle";
import type { IPlacedDeformation } from "../vertex-deformation/IPlacedDeformation";

/** The one deformation of each cycle, shared by every mesh and pass. */
export const FORMATION_CYCLE_DEFORMATIONS: WeakMap<
  IAutoMovieRenderFormationCycle,
  IPlacedDeformation
> = new WeakMap();
