import type { IAutoMovieMaterial } from "@automovie/interface";
import type * as THREE from "three";

import type { IAutoMovieRenderSoftBodyObject } from "../../scene/geometry/IAutoMovieRenderSoftBodyObject";
import type { ISoftPropCordTopology } from "./ISoftPropCordTopology";

/** The mounted mesh and the topology of its last visible cord frame. */
export interface IMountedSoftProp {
  /** The mounted soft-body projection. */
  projection: IAutoMovieRenderSoftBodyObject;

  /** The topology of the last visible cord frame, if any was drawn. */
  topology: ISoftPropCordTopology | undefined;

  /** The projection's own material, drawn while no frame declares one. */
  readonly plain: THREE.Material | THREE.Material[];

  /** The last declared material and what was built from it. */
  dressed: { readonly declared: IAutoMovieMaterial; readonly drawn: THREE.Material } | undefined;
}
