import { AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieMotionHumanTouchEffectorAxis,
  IAutoMovieMotionHumanTouchEffector,
  IAutoMovieMotionHumanTouchEffectorDirectionChoice,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { prepareHumanTouchEffectorAxis } from "./prepareHumanTouchEffectorAxis";

/*
 * What touches in a touch: a hand surface, or the tip of a tool the hand holds,
 * stated in the hand's anatomical axes (where the fingers point, where the palm
 * faces and where the thumb points at rest) as shares of the hand's length, so
 * a held cup's rim or a spoon's bowl is placed on the mouth without a prop.
 * Also the effector's displayed point the verdicts read, the skin's stand-off
 * from the hand's own colliders and the arm goal that lays the effector on a
 * contact point.
 */

/**
 * The axes of AutoMovieMotionHumanTouchEffectorAxis, as data.
 */
const HUMAN_TOUCH_EFFECTOR_AXES = [
  "fingers",
  "palm",
  "thumb",
  "grasp",
  "-fingers",
  "-palm",
  "-thumb",
  "-grasp",
] as const satisfies readonly NonNullable<AutoMovieMotionHumanTouchEffectorAxis>[];

/**
 * A direction of the hand in its rest frame.
 * Parameter side: The hand.
 * Returns: The reader of the unit vector of an axis, or of weights on the three
 * anatomical axes.
 * A `parameter` refusal on `direction` that lists the
 * hand's axes, when every weight is zero.
 */
export function prepareHumanTouchEffectorDirection(
  side: AutoMovieHumanSide,
): (
  direction: IAutoMovieMotionHumanTouchEffector.Direction,
) => IAutoMovieVector3 {
  const axisOf: ReturnType<typeof prepareHumanTouchEffectorAxis> =
    prepareHumanTouchEffectorAxis(side);
  const fingers: IAutoMovieVector3 = axisOf("fingers");
  const palm: IAutoMovieVector3 = axisOf("palm");
  const thumb: IAutoMovieVector3 = axisOf("thumb");
  return (
    direction: IAutoMovieMotionHumanTouchEffector.Direction,
  ): IAutoMovieVector3 => {
    const mode: IAutoMovieMotionHumanTouchEffectorDirectionChoice =
      readDirection(direction);
    if (mode.type === "axis") return axisOf(mode.axis);
    const { weights } = mode;
    const sum: IAutoMovieVector3 = AutoMovieEngineVector3.add(
      AutoMovieEngineVector3.add(
        AutoMovieEngineVector3.add(
          { x: 0, y: 0, z: 0 },
          AutoMovieEngineVector3.scale(fingers, weights.fingers ?? 0),
        ),
        AutoMovieEngineVector3.scale(palm, weights.palm ?? 0),
      ),
      AutoMovieEngineVector3.scale(thumb, weights.thumb ?? 0),
    );
    if (AutoMovieEngineVector3.length(sum) <= 1e-9)
      throw new AutoMovieMotionHumanRefusal({
        kind: "parameter",
        axis: "direction",
        value: direction,
        feasible: {
          kind: "alternatives",
          values: HUMAN_TOUCH_EFFECTOR_AXES,
        },
        reason:
          "a direction of the hand weighs its three axes, and every weight given is 0, so it points nowhere",
        fix: "name one of the hand's axes, or give at least one axis a weight that is not 0",
      });
    return AutoMovieEngineVector3.normalize(sum);
  };
}

/**
 * The tagged choice of a direction. An axis name is the axis shorthand and
 * flat weights predate the tag; weights declare no tag, so the tag's presence
 * tells the tagged forms from them.
 */
function readDirection(
  input: IAutoMovieMotionHumanTouchEffector.Direction,
): IAutoMovieMotionHumanTouchEffectorDirectionChoice {
  if (typeof input === "string") return { type: "axis", axis: input };
  return "type" in input ? input : { type: "weights", weights: input };
}
