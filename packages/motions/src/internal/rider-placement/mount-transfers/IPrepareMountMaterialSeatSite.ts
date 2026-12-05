import type {
  IAutoMovieAffordance,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

/*
 * One preparation's already-observed material and named site poses.
 */
/**
 * A named material contact from the same observation as its solid.
 */
export interface IPrepareMountMaterialSeatSite {
  /**
   * The original posed model-local declaration.
   */
  affordance: IAutoMovieAffordance;

  /**
   * The contact's world placement at the preparation second.
   */
  frame: IAutoMovieRigidTransform;
}
