import type {
  IAutoMovieGarmentSolver,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import type { settleGarment } from "./settleGarment";

/** One fitting, in order. The unjoined copies are needed only until the weight takes over. */
export interface IGarmentWear {
  /** Draw the open panels, or return null when their seams meet already. */
  draw(): IAutoMovieStagingResult<Float64Array, Float64Array> | null;

  /** Weld the copies, retain the sewing findings and let the sewn particles settle. */
  hang(
    drawing: IAutoMovieStagingResult<Float64Array, Float64Array> | null,
  ): ReturnType<typeof settleGarment>;

  /** Report the final extension and all findings in the order encountered. */
  finish(
    settled: ReturnType<typeof settleGarment>,
  ): ReturnType<IAutoMovieGarmentSolver["wear"]>;
}
