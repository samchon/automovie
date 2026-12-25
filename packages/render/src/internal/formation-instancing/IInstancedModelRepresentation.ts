import type { IAutoMovieRenderFormationClip } from "../../scene/formation/IAutoMovieRenderFormationClip";
import type { IInstancedGeometry } from "./IInstancedGeometry";

/**
 * Rigid prototype geometry with the cycle baked after its rest-space
 * extraction. An adopted rigid object has a null cycle; a generated model may
 * also return null when no bake was requested or its source supplies no motion or
 * skeleton.
 */
export interface IInstancedModelRepresentation<
  Cycle extends IAutoMovieRenderFormationClip | null =
    IAutoMovieRenderFormationClip | null,
> extends IInstancedGeometry {
  /** Baked rigid-part matrix table, or null for the static representation. */
  cycle: Cycle;
}
