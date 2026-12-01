import type { IHumanKnotTimingTimed } from "./IHumanKnotTimingTimed";
import { alongHumanKnotTiming } from "./alongHumanKnotTiming";
import { humanLastAtOrBelow } from "./humanLastAtOrBelow";
import { humanQuinticSegmentPosition } from "./humanQuinticSegmentPosition";

/*
 * The position at a second of a timed piece: the path parameter from the
 * constant-acceleration time map (`ConstAccel::evalParams`), then the path.
 * Parameter timed: The timed piece.
 * Parameter seconds: The instant from the piece's start, held within its span.
 * Returns: Each coordinate's position.
 */
export function readHumanKnotTimingPosition(
  timed: IHumanKnotTimingTimed,
  seconds: number,
): number[] {
  const s: number = alongHumanKnotTiming(timed, seconds)[0];
  const j: number = humanLastAtOrBelow(
    timed.stations,
    s,
    timed.segments.length - 1,
  );
  return humanQuinticSegmentPosition(
    timed.segments[j]!,
    s - timed.stations[j]!,
  );
}
