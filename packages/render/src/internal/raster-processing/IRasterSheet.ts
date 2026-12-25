import type {
  IAutoMovieCaptureBudget,
  IAutoMovieRasterImage,
  IAutoMovieRasterLabelFont,
} from "@automovie/interface";

/**
 * A contact sheet being filled one picture at a time, in row-major order.
 *
 * {@link createRasterSheet} allocates one, {@link addRasterSheetFrame} reduces
 * a picture into the next cell and captions it, and
 * {@link finishRasterSheet} cuts the sheet to its filled cells.
 */
export interface IRasterSheet {
  /** The sheet pixels, opaque RGBA. */
  readonly sheet: IAutoMovieRasterImage;

  /** Cells filled so far. */
  count: number;

  /** Number of cells. */
  readonly capacity: number;

  /** Cells per row. */
  readonly columns: number;

  /** Cell width in pixels. */
  readonly cellWidth: number;

  /** Cell height in pixels, the picture alone. */
  readonly cellHeight: number;

  /** Height in pixels of the caption strip under each cell. */
  readonly strip: number;

  /** Lines of caption the strip holds. */
  readonly lines: number;

  /** The font of the captions. */
  readonly font: IAutoMovieRasterLabelFont;

  /** How a picture is reduced into its cell. */
  readonly reduction: IAutoMovieCaptureBudget["reduction"];
}
