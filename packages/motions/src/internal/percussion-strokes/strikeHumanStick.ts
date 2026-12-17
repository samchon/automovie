import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanInstrumentStroke,
  IAutoMovieMotionHumanVariation,
} from "@automovie/interface";

import { varyHumanQuantity } from "../seeded-variation/varyHumanQuantity";
import { PERCUSSION_STROKE_HEIGHT } from "./PERCUSSION_STROKE_HEIGHT";
import { STICK_STROKE } from "./STICK_STROKE";
import { declareHumanStickStroke } from "./declareHumanStickStroke";

/** Strike a staged instrument once with the held stick for this occurrence. */
export function strikeHumanStick(
  context: IAutoMovieMotionHumanActionContext,
  props: Omit<IAutoMovieMotionHumanInstrumentStroke.IStickStroke, "height">,
): ReturnType<typeof STICK_STROKE> {
  const height: IAutoMovieMotionHumanVariation.IQuantified = varyHumanQuantity(
    context,
    { range: PERCUSSION_STROKE_HEIGHT },
  );
  const { clock, operation }: ReturnType<typeof declareHumanStickStroke> =
    declareHumanStickStroke({ ...props, height: height.value });
  return STICK_STROKE(context, {
    timing: { type: "sequence", props: clock },
    variations: [height.use],
    operands: [
      operation,
      {
        type: "custodyCarry",
        props: {
          prop: props.stick,
          sides: [props.hand],
          start: "start",
          end: "end",
        },
      },
    ],
  });
}
