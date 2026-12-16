import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieResult,
} from "@automovie/interface";

import { refuseHumanMotion } from "../human-refusal-diagnostics/refuseHumanMotion";
import type { IHumanToolWork } from "./IHumanToolWork";
import type { IStir } from "./prepare-human-tool-stir/IStir";
import { prepareStirCircle } from "./prepareStirCircle";

/** Place the stirring circle between the vessel floor and rim. */
export function prepareHumanToolStir(
  stir: IStir,
  context?: Pick<IAutoMovieMotionHumanActionContext, "subject" | "offset">,
): IAutoMovieResult<IHumanToolWork, IAutoMovieMotionError, null> {
  const { subject, inside } = stir;
  if ((inside.width ?? 0) <= 0)
    return refuseHumanMotion({
      performer: context?.subject ?? "",
      kind: "affordance",
      axis: "on",
      value: subject,
      reason: `${subject}'s inside declares no width to stir in`,
      fix: "give the vessel's inside its width, as createVessel does",
    }, context?.offset);
  const { floor, depth, work } = prepareStirCircle(stir);
  if (stir.length <= depth)
    return refuseHumanMotion({
      performer: context?.subject ?? "",
      kind: "reach",
      axis: "prop",
      value: stir.length,
      feasible: { kind: "range", minimum: depth, maximum: null, unit: "m" },
      reason: `the spoon reaches ${stir.length.toFixed(3)} m from its grip, short of the ${depth.toFixed(3)} m from ${subject}'s rim to the stirring depth`,
      fix: "stir with a longer spoon, or a shallower vessel",
    }, context?.offset, floor);
  return { success: true, value: work(stir.forward) };
}
