import type { IAutoMoviePhysicalShapeBounds } from "@automovie/interface";

import type { IPrepareMountSeatSolid } from "./IPrepareMountSeatSolid";
import type { PlateShape } from "./IPrepareMountTreadPlate-operations/PlateShape";

/*
 * Material, source pose and the retained local placement.
 */
/**
 * The actual plate, already associated with its named contact.
 */
export interface IPrepareMountTreadPlate extends IPrepareMountSeatSolid {
  /**
   * The finite box in the named tread's axes.
   */
  shape: PlateShape;

  /** Bounds at the admitted pose in the named tread's axes. */
  readonly bounds: IAutoMoviePhysicalShapeBounds.IResult;
}
