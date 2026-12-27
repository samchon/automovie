import type { ICrossingDepth } from "./ICrossingDepth";
import type { ICrossingRecord } from "./ICrossingRecord";

/**
 * Judge one place and keep it when it tells more than what is kept.
 *
 * A place is beyond what is admitted when it is so by more than the tolerance even if the error
 * made it too deep. When only the error could make it so, the pair stays open. A depth up to the
 * tolerance is a touch and is not told.
 */
export function noteCrossingDepth(record: ICrossingRecord, place: ICrossingDepth): void {
  const { tolerance, error }: ICrossingRecord = record;
  const beyond: number = place.depth - place.allowed;
  if (beyond - error > tolerance) {
    if (record.worst === null || beyond > record.worst.depth - record.worst.allowed)
      record.worst = place;
    return;
  }
  if (beyond + error > tolerance) record.open = true;
  if (
    place.allowed > 0 &&
    place.depth > tolerance &&
    (record.admitted === null || place.depth > record.admitted.depth)
  )
    record.admitted = place;
}
