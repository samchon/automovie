import type { IHumanKnotTimingTimed } from "./IHumanKnotTimingTimed";
import { prepareAlongHumanKnotTiming } from "./prepareAlongHumanKnotTiming";
import { prepareHumanLastAtOrBelow } from "./prepareHumanLastAtOrBelow";
import { prepareHumanQuinticSegmentPosition } from "./quintic/prepareHumanQuinticSegmentPosition";

/**
 * The position at a second of a timed piece: the path parameter from the
 * constant-acceleration time map (`ConstAccel::evalParams`), then the path.
 * Parameter timed: The timed piece.
 * Returns: The reader of each coordinate's position from the second since the
 * piece's start, held within its span.
 */
export function prepareReadHumanKnotTimingPosition(
  timed: IHumanKnotTimingTimed,
): (t: number) => number[] {
  const { stations } = timed;
  const along: ReturnType<typeof prepareAlongHumanKnotTiming> = prepareAlongHumanKnotTiming(
    timed,
  );
  const at: (x: number) => number = prepareHumanLastAtOrBelow(
    stations,
    timed.segments.length - 1,
  );
  const segments: ReturnType<typeof prepareHumanQuinticSegmentPosition>[] = timed.segments.map(
    (segment: IHumanKnotTimingTimed["segments"][number]) =>
      prepareHumanQuinticSegmentPosition(segment),
  );
  return (t: number): number[] => {
    const s: number = along(t)[0];
    const j: number = at(s);
    return segments[j]!(s - stations[j]!);
  };
}
