import type { IAutoMovieRenderFormationClip } from "../../scene/formation/IAutoMovieRenderFormationClip";
import type { ISymbolSlot } from "../scene-assembly/ISymbolSlot";
import { createSymbolSlot } from "../scene-assembly/createSymbolSlot";
import type { IPlacedDeformation } from "../vertex-deformation/IPlacedDeformation";

/** The one deformation of each cycle, shared by every mesh and pass. */
export const FORMATION_CYCLE_DEFORMATIONS: ISymbolSlot<
  IAutoMovieRenderFormationClip,
  IPlacedDeformation
> = createSymbolSlot("automovieFormationCycleDeformations");
