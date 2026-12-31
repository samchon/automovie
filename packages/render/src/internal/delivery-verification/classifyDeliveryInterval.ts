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
 * @param positions Window positions for successive observations of one detector.
 */
export function classifyDeliveryInterval(
  measured: IDeliveryInterval,
  allowed: readonly IDeliveryInterval[],
  drawn: readonly IDeliveryInterval[] | null | undefined,
  positions?: [number, number],
): IDeliveryContentPiece[] {
  let start = measured.start;
  if (compareDeliveryTimestamps(start, measured.end) >= 0) return [];
  if (drawn === null) return [{ ...measured, outcome: "unclassified" }];
  const authored = deliveryWindowsContain(allowed, start, positions?.[0]);
  const reference = drawn === undefined
    ? undefined
    : deliveryWindowsContain(drawn, start, positions?.[1]);
  const pieces: IDeliveryContentPiece[] = [];
  while (true) {
    // At equal times consume the authored edge first. The preceding piece
    // ends on its clock and the next starts on the reference clock.
    const cursor = reference?.next !== undefined &&
      (authored.next === undefined || compareDeliveryTimestamps(reference.next, authored.next) < 0)
      ? reference
      : authored;
    const lastEdge: boolean =
      cursor.next === undefined || compareDeliveryTimestamps(cursor.next, measured.end) >= 0;
    const end = lastEdge ? measured.end : cursor.next!;
    const outcome: IAutoMovieDeliveryContentAudit.Outcome =
      reference && !reference.inside
        ? "unexpected"
        : authored.inside
          ? "intentional"
          : reference === undefined
            ? "unclassified"
            : "drawn";
    if (compareDeliveryTimestamps(start, end) < 0) {
      const last = pieces.at(-1);
      if (last?.outcome === outcome) last.end = end;
      else pieces.push({ outcome, start, end });
    }
    if (lastEdge) break;
    cursor.advance();
    start = end;
  }
  if (positions) {
    positions[0] = authored.index;
    positions[1] = reference?.index ?? 0;
  }
  return pieces;
}
