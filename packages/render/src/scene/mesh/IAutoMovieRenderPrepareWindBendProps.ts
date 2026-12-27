import type { IAutoMovieWind } from "@automovie/interface";
import type { AutoMoviePhysicsWind } from "@automovie/physics";
import type * as THREE from "three";

/** Inputs for `AutoMovieRenderWindBend.prepare`. */
export interface IAutoMovieRenderPrepareWindBendProps {
  /**
   * Declared wind field for the shot. Still air turns nothing and leaves every
   * material untouched.
   */
  wind: IAutoMovieWind;

  /** Flexible plate meshes and their physical beam parameters. */
  plates: readonly IAutoMovieRenderPrepareWindBendProps.IPlate[];
}

/** Nested contracts of {@link IAutoMovieRenderPrepareWindBendProps}. */
export namespace IAutoMovieRenderPrepareWindBendProps {
  /** One flexible plate mesh and its supporting beam. */
  export interface IPlate {
    /**
     * Mounted mesh (or instanced mesh) of connected blade pieces whose texture
     * `v` runs from 0 at the anchor to 1 at the tip.
     */
    mesh: THREE.Mesh;

    /** Supporting beam parameters carrying the area of one plate. */
    beam: AutoMoviePhysicsWind.IBeam;
  }
}
