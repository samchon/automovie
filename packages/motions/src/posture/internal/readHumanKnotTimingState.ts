import type { IHumanKnotTimingTimed } from "./IHumanKnotTimingTimed";
import type { IHumanQuinticSegmentState } from "./IHumanQuinticSegmentState";
import { alongHumanKnotTiming } from "./alongHumanKnotTiming";
import { humanLastAtOrBelow } from "./humanLastAtOrBelow";
import { humanQuinticSegmentState } from "./humanQuinticSegmentState";

/*
 * The state at a second of a timed piece, by the chain rule on q(s(t)): q̇ =
 * q' ṡ, q̈ = q' s̈ + q'' ṡ², and q⃛ = q''' ṡ³ + 3 q'' ṡ s̈, the path
 * acceleration constant over each grid interval.
 * Parameter timed: The timed piece.
 * Parameter seconds: The instant from the piece's start, held within its span.
 * Returns: The state there, in the coordinates' units per second.
 */
export function readHumanKnotTimingState(
  timed: IHumanKnotTimingTimed,
  seconds: number,
): IHumanQuinticSegmentState {
  const [s, sd, sdd]: [number, number, number] = alongHumanKnotTiming(
    timed,
    seconds,
  );
  const j: number = humanLastAtOrBelow(
    timed.stations,
    s,
    timed.segments.length - 1,
  );
  const at: IHumanQuinticSegmentState = humanQuinticSegmentState(
    timed.segments[j]!,
    s - timed.stations[j]!,
  );
  return {
    position: at.position,
    velocity: at.velocity.map((v: number): number => v * sd),
    acceleration: at.velocity.map(
      (v: number, c: number): number =>
        v * sdd + at.acceleration[c]! * sd * sd,
    ),
    jerk: at.jerk.map(
      (v: number, c: number): number =>
        v * sd * sd * sd + 3 * at.acceleration[c]! * sd * sdd,
    ),
  };
}
