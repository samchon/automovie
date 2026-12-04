import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanEntryState,
  IAutoMovieMotionHumanWalkPace,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IWalkStrideFlight } from "./IWalkStrideFlight";
import { WalkPace } from "../../compose/locomotion/WalkPace";
import { walkStrideAirborne } from "./walkStrideAirborne";

/*
 * The gait's timing, in stride where a foot is in the air.
 * Parameter props: The pace's inputs, without the stood time.
 * Parameter longest: The longest step, metres.
 * Parameter entry: The entry state.
 * Parameter way: The way's opening direction, a horizontal unit vector, or
 * undefined for no way.
 * Returns: The timing.
 */
export function walkStridePace(
  props: IAutoMovieMotionHumanWalkPace.IProps,
  longest: number,
  entry: IAutoMovieMotionHumanEntryState,
  way: IAutoMovieVector3 | undefined,
  flight?: IWalkStrideFlight,
): WalkPace {
  if (flight !== undefined)
    return WalkPace.fit({ ...props, firstPlant: flight.remaining }, longest);
  const flying: AutoMovieHumanSide | undefined = walkStrideAirborne(entry);
  if (flying === undefined) return WalkPace.fit(props, longest);
  const opening: WalkPace = WalkPace.fit({ ...props, stride: 0 }, longest);
  const speed: number = props.entrySpeed ?? 0;
  if (speed <= 0 || way === undefined) return opening;
  const standing: IAutoMovieVector3 =
    entry.feet[flying === "left" ? "right" : "left"].ankle;
  const ahead: number =
    (standing.x - entry.posture.root.x) * way.x +
    (standing.z - entry.posture.root.z) * way.z;
  const T: number = opening.period;
  const stood: number = Math.min(
    2 * T - opening.swing,
    T,
    Math.max(0, (opening.front * opening.stride - ahead) / speed),
  );
  return WalkPace.fit({ ...props, stride: stood }, longest);
}
