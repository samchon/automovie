import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPartStepLocomote,
  IAutoMovieMotionHumanPartTravel,
} from "@automovie/interface";

import { AutoMovieMotionCompiler } from "../../primitives/compiler/AutoMovieMotionCompiler";
import type { AutoMovieMotionHumanLocomotion } from "../../templates/locomotion/walking/AutoMovieMotionHumanLocomotion";
import { prepareBuiltinMotion } from "../motion-compiler/prepareBuiltinMotion";
import { TRAVEL_STAND_AT_END } from "./TRAVEL_STAND_AT_END";

/** Wait, travel within the window and hold the stance reached. */
export function performWindowedTravel(
  context: IAutoMovieMotionHumanActionContext,
  window: AutoMovieMotionHumanLocomotion.IWindow,
  travel:
    | IAutoMovieMotionHumanPartStepLocomote<"move" | "hold">
    | IAutoMovieMotionHumanPartTravel<"move" | "hold">,
): ReturnType<typeof prepareTravel> {
  return (travel.type === "travel" ? prepareTravel : prepareLocomotion)(context, {
    timing: {
      phases: [
        { name: "wait", length: window.wait ?? 0, fixed: true, event: false },
        { name: "move", length: window.seconds, fixed: true },
        { name: "hold", length: window.hold ?? 0, fixed: true },
      ],
    },
    operands: [travel],
  });
}

const prepareTravel: ReturnType<typeof windowed> = windowed("travel");

const prepareLocomotion: ReturnType<typeof windowed> = windowed("stepLocomote");

/** The composition whose base is the travel operation. */
function windowed(
  operation: "travel" | "stepLocomote",
): ReturnType<typeof prepareBuiltinMotion<"wait" | "move" | "hold">> {
  return prepareBuiltinMotion(() =>
    AutoMovieMotionCompiler.human<"wait" | "move" | "hold">({
      type: "human",
      timing: { type: "input" },
      base: { type: "input", operation, index: 0 },
      parts: [],
      policy: { decisive: "arrive", interrupts: TRAVEL_STAND_AT_END },
    }),
  );
}
