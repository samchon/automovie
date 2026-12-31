import type { AutoMovieGeometrySheetMeshOperations } from "@automovie/geometry";
import type {
  IAutoMovieModelYieldSheet,
  IAutoMovieStagingResult,
  IAutoMovieVector3,
} from "@automovie/interface";

import { sheetCellLength } from "../internal/sheet-mechanics/sheetCellLength";
import { sheetDensity } from "../internal/sheet-mechanics/sheetDensity";

/** Material mesh resolution and distributed mass of a thin sheet. */
export namespace AutoMoviePhysicsSheetMechanics {
  /** The requested diameter or estimated spacing and the material length used to cap it, both in metres. */
  export type ICellLengthResult = IAutoMovieStagingResult<number> & {
    /** Null on refusal or when the material length exceeds binary64 range. */
    readonly bendingLength: number | null;
  };

  /** The undeformed panels and everything that loads them during bending. */
  export interface ICellLengthProps {
    /**
     * Bending stiffness, N m.
     *
     * @minimum 0
     */
    readonly bend: number;

    /**
     * Mass that is spread evenly over the sheet, kg: its own and that of prints
     * and other loads that bend with it.
     *
     * @minimum 0
     */
    readonly mass: number;

    /**
     * All other carried mass, kg. It counts as one load at one point.
     *
     * @minimum 0
     */
    readonly carried: number;

    /**
     * Middle planes before joining. Supply complete forms in one frame to
     * measure the span of a folded sheet. Areas alone assume a convex surface.
     *
     * @minItems 1
     */
    readonly forms: readonly (IPanel | AutoMovieGeometrySheetMeshOperations.ISheetForm)[];

    /**
     * Magnitude of gravity, m/s². For a sheet that rests in a steadily accelerated
     * frame, that of gravity less this acceleration. Level and upward are then
     * meant against this pull.
     *
     * @exclusiveMinimum 0
     */
    readonly gravity: number;

    /**
     * The one hold that bears the whole weight of the sheet at rest, as it stands
     * in one pose. Leave it out where several holds may stretch the sheet between
     * them, where the hold is curved, or where its width is unknown. Sizing then
     * uses the estimate for a straight bend under unknown tension.
     */
    readonly hold?: IHold;

    /**
     * Bounds valid over every panel and the whole requested motion. Omit
     * where only a rest estimate is known. With these bounds the returned
     * length limits each material triangle's diameter, including diagonals.
     */
    readonly accuracy?: IAutoMovieModelYieldSheet.ISurfaceAccuracy;
  }

  /** A convex panel of the sheet before joining. */
  export interface IPanel extends Pick<AutoMovieGeometrySheetMeshOperations.ISheetForm, "area"> {
    /**
     * Ordered corners in the middle plane, in metres. A load may concentrate at
     * the sharpest corner. With only an area, sizing assumes a right angle.
     *
     * @minItems 3
     */
    readonly outline?: readonly IAutoMovieVector3[];
  }

  /** One straight hold, or one at a point. */
  export interface IHold {
    /**
     * Metres over which it holds the sheet along a level line. It is 0 for a point
     * and for every slanted line, since the whole weight can gather at the upper
     * end of one. The level share of its length is no bound.
     *
     * @minimum 0
     */
    readonly width: number;

    /**
     * Metres that the sheet measures along the line of the hold, in it and on
     * both sides. For a point, across the way from it to the middle of the
     * sheet, and for a sheet that only lies on something, its least measure.
     *
     * @exclusiveMinimum 0
     */
    readonly breadth: number;

    /**
     * Start of a clipped level line in metres from the least projection of
     * one convex panel along it. The interval must fit within the breadth.
     * Either direction gives the same estimate. Omit for an unknown interval.
     *
     * @minimum 0
     */
    readonly start?: number;

    /**
     * Projection of the combined mass centre of the undeformed panel and
     * its loads, metres from the same end as `start`. Supply it only with
     * a clipped interval of positive width. Omit for an unknown location.
     *
     * @minimum 0
     */
    readonly centre?: number;

    /**
     * Full extent of that panel perpendicular to the level line in its
     * plane, in metres. It bounds the length of each transverse strip.
     * Without it the calculation uses the mean depth.
     *
     * @exclusiveMinimum 0
     */
    readonly depth?: number;
  }

  /** The actual triangulation and the mass that it carries uniformly. */
  export interface IDensityProps {
    /**
     * Bare mass, kg.
     *
     * @minimum 0
     */
    readonly mass: number;

    /**
     * Distributed load alone, kg.
     *
     * @minimum 0
     */
    readonly spread: number;

    /** Rest points in metres. */
    readonly points: readonly IAutoMovieVector3[];

    /** Triples indexing the rest points. */
    readonly triangles: Uint32Array;
  }

  /**
   * Material triangle diameter with declared motion bounds, otherwise
   * estimated grid spacing at rest. Both are in metres.
   * Never more than half the gravito-elastic bending length, and zero for a sheet
   * without bending stiffness. Reports every load, panel, gravity and hold out of
   * range, and has no value then.
   *
   * With `accuracy`, the position limit is 1/200 of the square root
   * of the largest panel area or the measured breadth if smaller.
   * The bound requires the declared limits throughout the motion and
   * triangles confined to individual panels. Compare the longest edge
   * after laying, joining and clamping with the returned diameter.
   * If no positive diameter can be established the result includes
   * an undecided finding. Zero stiffness
   * still gives zero, which cannot be used to lay a positive mesh.
   *
   * Without `accuracy`, every positive spacing carries an `undecided`
   * warning. The estimate targets 0.5% on a strip with straight bends.
   * It does not bound the diagonal of a cell or guarantee the
   * displacement of a two-dimensional sheet. The strip describes a
   * rectangle that hangs from a level line over its whole breadth and carries
   * nothing at one place. Without a hold, the tension is unknown. The
   * sheet leaves the line at most 30 degrees upward, or in any direction if it is
   * no deeper from the line than its bending length. The proof for that depth
   * covers the strip equations alone.
   * For a deeper sheet the greatest error was calculated over a range of depths. A
   * deeper one can fall to either side farther upward, and no length of cells
   * decides to which.
   *
   * It counts cells that are held up to the line and no farther, since a sheet is
   * stiff in the held ones. Where they reach past the line by `g`, a small part of
   * the depth, places are off by less than `11 g` more if the sheet leaves at most
   * 30 degrees upward, and by less than `g` if it is no deeper than its bending
   * length. A long sheet comes to about `2 g sin(a / 2)`, with the angle `a` from
   * the plumb line at which it leaves, but that is no bound. One that hangs
   * straight down is not off at all.
   *
   * Uneven depth, a partial or slanted hold and a concentrated load can all
   * change the local tension. The estimate uses the sharpest supplied corner
   * up to a right angle. With a mass centre it also sizes for a pair of
   * vertical forces at the ends of the interval that balance the imposed
   * load outside the directly supported strip and all placed weights.
   * On a partial line the moment also sets a minimum peak traction where
   * the line carries the weight without a separate couple. This gives no
   * upper bound on local traction or the effect of holding a whole cell
   * at a point. Placed panels limit the size estimate for a folded sheet.
   * Their extent does not determine the loads across a seam.
   *
   * All of this is for a sheet at rest in one pose of its hold. The answer stays
   * the same while the hold turns about the plumb line, or about its own level line
   * in the directions above. For any other pose, call it again with the hold as it
   * stands there. Cells already laid serve that pose too if they are not longer
   * than the new answer. Nothing is told for a sheet that swings. The end of a
   * falling one can be drawn far harder than by its weight.
   */
  export function cellLength(
    props: ICellLengthProps,
  ): ICellLengthResult {
    return sheetCellLength(props);
  }

  /**
   * Kilograms per square metre after joining panels, excluding point loads.
   * Reports negative loads and a surface without area, and has no value then.
   */
  export function density(
    props: IDensityProps,
  ): IAutoMovieStagingResult<number> {
    return sheetDensity(props);
  }
}
