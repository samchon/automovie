import type { IAutoMovieWind } from "@automovie/interface";
import type { AutoMoviePhysicsWind } from "@automovie/physics";
import type * as THREE from "three";

/** What `AutoMovieRenderLeaves.prepare` turns the leaves of a shot with. */
export interface IAutoMovieRenderPrepareLeavesProps {
  /**
   * The shot's wind, the same that bends the limbs. Still air turns nothing and
   * leaves every material as it was.
   */
  wind: IAutoMovieWind;

  /** Each kind of leaf and the mesh that draws it. */
  leaves: readonly IAutoMovieRenderPrepareLeavesProps.IKind[];
}

/** The parts of {@link IAutoMovieRenderPrepareLeavesProps}. */
export namespace IAutoMovieRenderPrepareLeavesProps {
  /** One kind of leaf. */
  export interface IKind {
    /**
     * The mounted mesh of its blades, a mesh or an instanced mesh of rigid
     * placements. Each connected piece of it is one leaf whose texture `v` runs
     * from 0 at the stem to 1 at the tip, as a foliage shape writes it.
     */
    mesh: THREE.Mesh;

    /** Its stem as a beam, carrying one blade's area as `leaves`. */
    beam: AutoMoviePhysicsWind.IBeam;
  }
}
