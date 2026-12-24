import type { IGarmentCloth } from "../internal/garment-wear/IGarmentCloth";
import { writeGarmentSheet } from "../internal/garment-wear/writeGarmentSheet";

/** A sewn garment as a loose part, which hangs, swings and folds with everything else that is loose. */
export namespace AutoMoviePhysicsGarmentSheet {
  /** What a sheet reads of its cloth. */
  export type ICloth = IGarmentCloth;

  /** Make a sheet of a sewn cloth, laid where it was put. */
  export const write: typeof writeGarmentSheet = writeGarmentSheet;
}
