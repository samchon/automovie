import type { IAutoMovieSemanticMask } from "@automovie/interface";

import type { IControlChannelReport } from "./IControlChannelReport";

/**
 * Keep the first mask frame's palette and refuse a later frame painted with
 * another, since one channel cannot carry two conventions.
 */
export function admitControlChannelMask(
  report: Pick<IControlChannelReport, "mask">,
  index: number,
  mask: IAutoMovieSemanticMask | null,
): void {
  if (report.mask === undefined) {
    report.mask = mask;
    return;
  }
  if ((report.mask?.digest ?? null) !== (mask?.digest ?? null))
    throw new Error(
      `Control frame ${index} painted its mask with another palette than frame 0`,
    );
}
