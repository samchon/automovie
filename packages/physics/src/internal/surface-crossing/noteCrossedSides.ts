import type { ICrossingDirection } from "./ICrossingDirection";
import type { ICrossingReading } from "./ICrossingReading";
import type { ICrossingRecord } from "./ICrossingRecord";
import type { ICrossingTouches } from "./ICrossingTouches";
import { findCrossingTouches } from "./findCrossingTouches";
import { judgeUnsteadySides } from "./judgeUnsteadySides";
import { measureCrossedSides } from "./measureCrossedSides";
import { noteCrossingDepth } from "./noteCrossingDepth";
import { prepareCrossingWalk } from "./prepareCrossingWalk";

/**
 * Judge two surfaces, of which one is open, by the smaller sides of their cuts.
 *
 * Of the two surfaces the one that the cut parts tells more than one it only slits, then a closed
 * one more than an open one, then the one that reaches less far. Where the errors of the pair
 * decide which one it is, both have to give the same verdict, and otherwise the pair stays open.
 *
 * @param directions Both directions of the pair.
 * @returns Whether the budget lasted.
 */
export function noteCrossedSides(
  directions: readonly ICrossingDirection[],
  record: ICrossingRecord,
): boolean {
  const readings: ICrossingReading[] = [];
  const ordered: readonly ICrossingDirection[] = [...directions].sort(
    (a: ICrossingDirection, b: ICrossingDirection): number =>
      Number(b.mover.closed) - Number(a.mover.closed),
  );
  for (const direction of ordered) {
    const reading: ICrossingReading | null = read(direction);
    if (reading === null) return false;
    readings.push(reading);
    // Nothing that an open surface tells comes before a closed one that is parted for sure.
    if (reading.closed && reading.parted && reading.settled) break;
  }
  readings.sort(
    (a: ICrossingReading, b: ICrossingReading): number =>
      Number(b.parted) - Number(a.parted) ||
      Number(b.places.length !== 0) - Number(a.places.length !== 0) ||
      Number(b.closed) - Number(a.closed) ||
      (a.places[0]?.depth ?? 0) - (b.places[0]?.depth ?? 0),
  );
  const told: ICrossingReading = readings[0]!;
  const other: ICrossingReading | undefined = readings[1];
  const isSure: boolean =
    other === undefined || told.beyond === other.beyond || isAhead(told, other);
  if (told.beyond === null || !isSure) record.open = true;
  else for (const place of told.places) noteCrossingDepth(record, place);
  return true;
}

/** Whether a reading comes before another one whatever the errors are. */
function isAhead(one: ICrossingReading, other: ICrossingReading): boolean {
  if (!one.settled) return false;
  const otherMayPart: boolean = other.parted || !other.settled;
  if (one.parted !== otherMayPart) return one.parted;
  if (!one.parted) {
    if (!one.steady || !other.steady || one.places.length === 0) return false;
    if (other.places.length === 0) return true;
  }
  return one.closed === other.closed ? one.high < other.low : one.closed;
}

function read(direction: ICrossingDirection): ICrossingReading | null {
  const touches: ICrossingTouches | null = findCrossingTouches(direction);
  if (touches === null) return null;
  const steady: boolean = touches.touching.size === 0 && touches.passing.size === 0;
  const walk: ReturnType<typeof prepareCrossingWalk> = prepareCrossingWalk(direction);
  const measured: ICrossingReading | null = measureCrossedSides(direction, walk, steady);
  if (measured === null || steady) return measured;
  const judged = judgeUnsteadySides(direction, touches, walk);
  if (judged === null) return null;
  return {
    ...measured,
    settled: judged.parted === measured.parted,
    beyond: judged.beyond,
    low: 0,
    high: Infinity,
  };
}
