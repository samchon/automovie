import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanStep,
} from "@automovie/interface";

import { prepareStepShuffleLocomotion } from "../locomotion-shuffle/prepareStepShuffleLocomotion";
import { prepareLocomotion } from "./prepareLocomotion";

/**
 * Walk over terrain, or walk, run, backpedal, crouch-walk, shuffle or
 * step-turn on a level floor.
 */
export function stepLocomote<Instant extends string>(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanStep.ILocomote<Instant>,
): IAutoMovieMotionHumanPreparedPart {
  if (props.mode === "shuffle")
    return prepareStepShuffleLocomotion(context, props).place(props);
  const opening: number = props.phases.time(props.start);
  return prepareLocomotion(context, props, opening).place(props);
}
