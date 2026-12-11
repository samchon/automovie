import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanDefault,
  IAutoMovieMotionHumanPickUp,
} from "@automovie/interface";

import { AutoMovieMotionHumanDefaults } from "../../authoring/AutoMovieMotionHumanDefaults";
import { refuseHumanOccupiedHand } from "../law/refuseHumanOccupiedHand";
import type { IPickUpLift } from "./IPickUpLift";
import { createHumanMotionAbort } from "../human-refusal-diagnostics/humanMotionAbort";
import { HumanMotionBound } from "../human-refusal-diagnostics/HumanMotionBound";

/** Admit the lift for the hand taking the grip, before choosing a grasp. */
export function resolvePickUpLift(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanPickUp.IParams>,
  side: AutoMovieHumanSide,
): IPickUpLift {
  const { lift, prop }: IAutoMovieMotionHumanPickUp.IParams = context.params;
  const other: AutoMovieHumanSide = side === "left" ? "right" : "left";
  const held = context.entry.holds[side];
  if (held !== undefined && held !== prop)
    refuseHumanOccupiedHand(
      "pickUp",
      side,
      held,
      context.entry.holds[other] !== undefined,
    );
  if (context.entry.holds[other] === prop) {
    if (lift !== undefined && lift !== 0)
      throw createHumanMotionAbort({
        kind: "parameter",
        axis: "lift",
        value: lift,
        feasible: { kind: "range", minimum: 0, maximum: 0, unit: "m" },
        reason: `the ${other} hand already carries ${prop}, so the ${side} hand only steadies it`,
        fix: "leave the lift out, or let the carrying hand lift it",
      });
    return { height: 0, defaults: [] };
  }
  if (lift !== undefined)
    return {
      height: HumanMotionBound.least("lift", lift, 0, "m"),
      defaults: [],
    };
  const height: IAutoMovieMotionHumanDefault.INumbered =
    AutoMovieMotionHumanDefaults.number(context, { key: "lift.height" });
  return {
    height: HumanMotionBound.least(
      "lift",
      height.value,
      0,
      "m",
    ),
    defaults: [height.use],
  };
}
