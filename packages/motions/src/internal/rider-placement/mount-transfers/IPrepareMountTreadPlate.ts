import type {
  IAutoMoviePhysicalShapeBounds,
  IAutoMoviePhysicalShapeBox,
} from "@automovie/interface";
import type { IPrepareMountSeatSolid } from "./prepareMountSeat";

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

/**
 * The physical box whose exposed upper face is the named tread.
 */
type PlateShape = IAutoMoviePhysicalShapeBox;
