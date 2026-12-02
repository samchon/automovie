import type { IAutoMovieRigidTransform, IAutoMovieVector3 } from "@automovie/interface";
import type { AutoMovieEnginePhysics } from "@automovie/engine";


/*
 * Model-local plane with an ordered boundary in the local XZ plane.
 */
export interface IHumanMaterialContactFace {
  /*
   * Frame carrying +Y out of the material.
   */
  frame: IAutoMovieRigidTransform;
  /*
   * Boundary in the frame's local XZ plane, metres.
   */
  outline: readonly IAutoMovieVector3[];
  /*
   * A prepared shape query in the face frame when the site owns one.
   */
  query?: ReturnType<
    typeof AutoMovieEnginePhysics.preparePhysicalShapeFaceContact
  >;
}
