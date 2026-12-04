import type { IHumanKnotTimingTimed } from "./IHumanKnotTimingTimed";
import type { IHumanQuinticSegmentState } from "../../posture/internal/IHumanQuinticSegmentState";
import { prepareAlongHumanKnotTiming } from "./prepareAlongHumanKnotTiming";
import { prepareHumanLastAtOrBelow } from "../../posture/internal/prepareHumanLastAtOrBelow";
import { prepareHumanQuinticSegmentState } from "../../posture/internal/prepareHumanQuinticSegmentState";

/*
 * The state at a second of a timed piece, by the chain rule on q(s(t)): q̇ =
 * q' ṡ, q̈ = q' s̈ + q'' ṡ², and q⃛ = q''' ṡ³ + 3 q'' ṡ s̈, the path
 * acceleration constant over each grid interval.
 * Parameter timed: The timed piece.
 * Returns: The reader of the state, in the coordinates' units per second, from
 * the second since the piece's start, held within its span.
 */
export function prepareReadHumanKnotTimingState(
  timed: IHumanKnotTimingTimed,
): (t: number) => IHumanQuinticSegmentState {
  const { stations } = timed;
  const along = prepareAlongHumanKnotTiming(timed);
  const find = prepareHumanLastAtOrBelow(stations, timed.segments.length - 1);
  const segments = timed.segments.map((segment) =>
    prepareHumanQuinticSegmentState(segment),
  );
  return (t: number): IHumanQuinticSegmentState => {
    const [s, sd, sdd]: [number, number, number] = along(t);
    const j: number = find(s);
    const at: IHumanQuinticSegmentState = segments[j]!(s - stations[j]!);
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
  };
}
