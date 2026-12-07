import type { IAutoMovieDeliveryContentAudit } from "@automovie/interface";

import { compareDeliveryTimestamps } from "./compareDeliveryTimestamps";
import { deliveryWindowsContain } from "./deliveryWindowsContain";
import type { IDeliveryContentPiece } from "./IDeliveryContentPiece";
import type { IDeliveryInterval } from "./IDeliveryInterval";

/**
 * Splits one measured interval at every allowance and reference boundary and
 * labels each piece: allowed pieces are intentional, the rest are drawn when
 * the reference shows the same condition, unexpected when the reference is
 * complete but clear, and unclassified without a complete reference. Adjacent
 * pieces with the same label are joined.
 */
export function classifyDeliveryInterval(
  measured: IDeliveryInterval,
  allowed: readonly IDeliveryInterval[],
  drawn: readonly IDeliveryInterval[] | null,
): IDeliveryContentPiece[] {
  const cuts: IAutoMovieDeliveryContentAudit.ITimestamp[] = [
    measured.start,
    measured.end,
  ];
  for (const window of [...allowed, ...(drawn ?? [])])
    for (const edge of [window.start, window.end])
      if (
        compareDeliveryTimestamps(edge, measured.start) > 0 &&
        compareDeliveryTimestamps(edge, measured.end) < 0
      )
        cuts.push(edge);
  cuts.sort(compareDeliveryTimestamps);

  const pieces: IDeliveryContentPiece[] = [];
  for (let index = 0; index + 1 < cuts.length; ++index) {
    const start = cuts[index]!;
    const end = cuts[index + 1]!;
    if (compareDeliveryTimestamps(start, end) >= 0) continue;
    const outcome: IAutoMovieDeliveryContentAudit.Outcome =
      deliveryWindowsContain(allowed, start)
        ? "intentional"
        : drawn === null
          ? "unclassified"
          : deliveryWindowsContain(drawn, start)
            ? "drawn"
            : "unexpected";
    const last = pieces.at(-1);
    if (last?.outcome === outcome) last.end = end;
    else pieces.push({ outcome, start, end });
  }
  return pieces;
}
