import type {
  IAutoMovieMotionEvent,
  IAutoMovieMotionHumanBicycleEffort,
} from "@automovie/interface";

import { HumanRide } from "./HumanRide";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";

/*
 * A bicycle effort's timeline: the rider rises off the seat no sooner than the
 * ride's take (`HumanRide.TAKE`), stands up after it, lowers no sooner than
 * standing, and sits again between lowering and the end; the rise lifts the
 * body some height. Cues: `seatOff`, `standing`, `lower` and `seatOn`.
 * Parameter params: The effort's seconds, instants and lift.
 * Returns: The effort's cues.
 * When the instants are out of order or out of the
 * effort, or the lift has no height.
 */
export function humanBicycleEffortTimeline(
  params: Pick<
    IAutoMovieMotionHumanBicycleEffort,
    "duration" | "seatOff" | "up" | "lower" | "seatOn" | "lift"
  >,
): IAutoMovieMotionEvent[] {
  const { duration: seconds, seatOff, up, lower, seatOn, lift } = params;
  AutoMovieMotionHumanRefusal.Bound.above("duration", seconds, HumanRide.TAKE, "s");
  AutoMovieMotionHumanRefusal.Bound.least("seatOff", seatOff, HumanRide.TAKE, "s");
  AutoMovieMotionHumanRefusal.Bound.above("up", up, seatOff, "s");
  AutoMovieMotionHumanRefusal.Bound.least("lower", lower, up, "s");
  AutoMovieMotionHumanRefusal.Bound.within("seatOn", seatOn, lower, seconds, "s", "minimum");
  AutoMovieMotionHumanRefusal.Bound.above("lift", lift, 0, "m");
  return [
    { name: "seatOff", share: seatOff / seconds },
    { name: "standing", share: up / seconds },
    { name: "lower", share: lower / seconds },
    { name: "seatOn", share: seatOn / seconds },
  ];
}
