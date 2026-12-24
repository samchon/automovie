import type { IAutoMovieDeliveryContentAudit } from "@automovie/interface";

import type { IDeliveryContentPiece } from "./IDeliveryContentPiece";
import type { IDeliveryInterval } from "./IDeliveryInterval";
import { compareDeliveryTimestamps } from "./compareDeliveryTimestamps";
import { deliveryWindowsContain } from "./deliveryWindowsContain";

/**
 * Splits one measured interval at every allowance and reference boundary and
 * labels each piece. An allowance speaks of the film's own content, so a piece
 * the reference does not show is unexpected even inside one. A piece the
 * reference shows is intentional inside an allowance and drawn outside it.
 * Adjacent pieces with the same label are joined.
 *
 * @param measured The interval of the delivery.
 * @param allowed The authored allowances of its detector.
 * @param drawn The intervals of the encoder's own input. Null when that input
 *   was to be compared but could not be measured: every piece is then
 *   unclassified. Undefined when the caller compares nothing: allowed pieces
 *   are then intentional and the rest unclassified.
 */
export function classifyDeliveryInterval(
  measured: IDeliveryInterval,
  allowed: readonly IDeliveryInterval[],
  drawn: readonly IDeliveryInterval[] | null | undefined,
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
      drawn === null
        ? "unclassified"
        : drawn !== undefined && !deliveryWindowsContain(drawn, start)
          ? "unexpected"
          : deliveryWindowsContain(allowed, start)
            ? "intentional"
            : drawn === undefined
              ? "unclassified"
              : "drawn";
    const last = pieces.at(-1);
    if (last?.outcome === outcome) last.end = end;
    else pieces.push({ outcome, start, end });
  }
  return pieces;
}
