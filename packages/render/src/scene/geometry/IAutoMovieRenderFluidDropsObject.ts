import type { IAutoMovieFluidDrops } from "@automovie/interface";
import type * as THREE from "three";

/**
 * The viewer-owned object of the last uploaded sample of drops. An update does not
 * bind it to a domain.
 */
export interface IAutoMovieRenderFluidDropsObject {
  /** One sphere instance per particle; add it to the current scene. */
  object: THREE.InstancedMesh;

  /**
   * Re-upload the particles of a newly sampled step; domain is not checked
   * here.
   */
  update: (sample: IAutoMovieFluidDrops) => void;

  /** Release the geometry, and the material when this object created it. */
  dispose: () => void;

  /** How many drops the last upload held. */
  count: () => number;
}
