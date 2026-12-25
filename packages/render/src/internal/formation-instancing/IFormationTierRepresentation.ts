import type { AutoMovieRenderFormationClip } from "../../scene/formation/AutoMovieRenderFormationClip";
import type { IInstancedModelRepresentation } from "./IInstancedModelRepresentation";

/**
 * Owned tier resources shared by all of its anonymous instance chunks. Static
 * tiers allocate no custom shadow materials and use Three's normal path.
 */
export interface IFormationTierRepresentation extends IInstancedModelRepresentation {
  /**
   * Null for a static tier; otherwise its shared directional/spot and point
   * projections.
   */
  shadows: AutoMovieRenderFormationClip.IShadowMaterials | null;
}
