import type { AutoMovieRenderInspectionGeometry } from "../../scene/AutoMovieRenderInspectionGeometry";
import type { IFindCollisionWitnessProps } from "./IFindCollisionWitnessProps";
import type { ICollisionSolid } from "./ICollisionSolid";

/**
 * One direction of a collision witness search: the moving part, the holding
 * part and their surfaces and solid.
 */
export interface ISearchDirection {
  mover: string;
  holder: string;
  source: AutoMovieRenderInspectionGeometry.IPartSurface;
  posed: AutoMovieRenderInspectionGeometry.ISurface;
  solid: ICollisionSolid;
  allowance: IFindCollisionWitnessProps["allowance"];
  budget: IFindCollisionWitnessProps["budget"];
}
