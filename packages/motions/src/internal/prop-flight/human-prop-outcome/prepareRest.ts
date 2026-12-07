import { AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanProp,
  IAutoMovieMotionHumanPropFlight,
  IAutoMovieProjectileContinue,
  IAutoMovieProjectileState,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareDecide as humanPropOutcomePrepareDecide } from "./prepareDecide";

/**
 * The point a body sticks at: its contact carried its embedding depth on
 * along its velocity; the contact itself for any other outcome.
 * Parameter prop: The prop.
 * Returns: Of what it struck and its state at the contact, world metres.
 */
export function prepareRest(
  prop: IAutoMovieMotionHumanProp,
  sphereRadius?: number,
): (
  struck: IAutoMovieMotionHumanPropFlight.IStruck,
  state: IAutoMovieProjectileState,
) => IAutoMovieVector3 {
  const decide: ReturnType<typeof humanPropOutcomePrepareDecide> = humanPropOutcomePrepareDecide(
    prop,
    sphereRadius,
  );
  return (
    struck: IAutoMovieMotionHumanPropFlight.IStruck,
    state: IAutoMovieProjectileState,
  ): IAutoMovieVector3 => {
    const outcome: IAutoMovieProjectileContinue.IOutcome | undefined =
      decide(struck);
    const speed: number = AutoMovieEngineVector3.length(state.velocity);
    return outcome?.kind === "stick" && speed > 0
      ? AutoMovieEngineVector3.add(
          state.position,
          AutoMovieEngineVector3.scale(state.velocity, outcome.depth / speed),
        )
      : state.position;
  };
}
