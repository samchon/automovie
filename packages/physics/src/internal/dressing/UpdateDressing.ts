import type { IAutoMovieGarmentStretchFit } from "@automovie/interface";

/** Append region descriptions after the public arguments, keeping the fifth slot for the read's observer. */
export type UpdateDressing = (
  ...args: [...Parameters<IAutoMovieGarmentStretchFit["update"]>, descriptions?: string[]]
) => IAutoMovieGarmentStretchFit.IReport;
