import type {
  AutoMovieHumanSide,
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanDefault,
  IAutoMovieMotionHumanPickUp,
  IAutoMovieResult,
} from "@automovie/interface";

import { AutoMovieMotionHumanDefaults } from "../../primitives/human/authoring/variation/AutoMovieMotionHumanDefaults";
import { admitHumanNumericRange } from "../human-refusal-diagnostics/admitHumanNumericRange";
import { refuseHumanMotion } from "../human-refusal-diagnostics/refuseHumanMotion";
import { readHumanOccupiedHand } from "../law/readHumanOccupiedHand";
import type { IPickUpLift } from "./IPickUpLift";

/** Admit the lift for the hand taking the grip, before choosing a grasp. */
export function resolvePickUpLift(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanPickUp.IParams>,
  side: AutoMovieHumanSide,
  params: IAutoMovieMotionHumanPickUp.IParams = context.params,
  onOffset?: () => void,
): IAutoMovieResult<IPickUpLift, IAutoMovieMotionError, null> {
  const { lift, prop }: IAutoMovieMotionHumanPickUp.IParams = params;
  function offset(): number {
    onOffset?.();
    return context.offset;
  }
  const other: AutoMovieHumanSide = side === "left" ? "right" : "left";
  const { holds } = context.entry;
  const held = holds[side];
  if (held !== undefined && held !== prop)
    return readHumanOccupiedHand(
      "pickUp",
      side,
      held,
      holds[other] !== undefined,
      undefined,
      offset(),
    );
  if (holds[other] === prop) {
    if (lift !== undefined && lift !== 0)
      return refuseHumanMotion({
        kind: "parameter",
        axis: "lift",
        value: lift,
        feasible: { kind: "range", minimum: 0, maximum: 0, unit: "m" },
        reason: `the ${other} hand already carries ${prop}, so the ${side} hand only steadies it`,
        fix: "leave the lift out, or let the carrying hand lift it",
      }, offset());
    return { success: true, value: { height: 0, defaults: [] } };
  }
  const height: IAutoMovieMotionHumanDefault.INumbered | undefined = lift === undefined
    ? AutoMovieMotionHumanDefaults.number(context, { key: "lift.height" })
    : undefined;
  const admitted: ReturnType<typeof admitHumanNumericRange> = admitHumanNumericRange(
    "lift",
    lift ?? height!.value,
    {
      kind: "range",
      minimum: 0,
      maximum: null,
      unit: "m",
    },
  );
  if (!admitted.success) return admitted;
  return {
    ...admitted,
    value: {
      height: admitted.value,
      defaults: height === undefined ? [] : [height.use],
    },
  };
}
