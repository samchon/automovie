import type {
  AutoMovieHumanLimb,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPreparedInput,
  IAutoMovieMotionHumanPreparedPart,
} from "@automovie/interface";

import { prepareHumanLimbBeneathGoal } from "../action-preparation/prepareHumanLimbBeneathGoal";
import type { IHumanLimbBeneath } from "./IHumanLimbBeneath";
import type { IHold } from "./prepare-human-limb-beneath/IHold";
import { prepareHumanLimbHolds } from "./prepareHumanLimbHolds";

/**
 * What a part beneath holds a limb by: the last of the context's `beneath`
 * parts' limb tracks on it, or posture tracks with a goal for it, whose window
 * holds the second, as the evaluator lays later tracks over earlier ones; none
 * when no part beneath holds the limb then. Each track's input is found once.
 * Parameter context: The occurrence's context.
 * Parameter limb: The limb.
 * Returns: The reader of a second. A limb track that holds the limb is one
 * value at every second of its window.
 */
export function prepareHumanLimbBeneath(
  context: IAutoMovieMotionHumanActionContext,
  limb: AutoMovieHumanLimb,
): (t: number) => IHumanLimbBeneath | undefined {
  const holds: readonly IHold[] = prepareHumanLimbHolds(context, limb);
  if (holds.length === 0) return (): undefined => undefined;
  const inputs: readonly IAutoMovieMotionHumanPreparedInput[] =
    holds.some(({ track }: IHold): boolean =>
      track.type === "limb" && track.input !== undefined)
      ? (context.beneath ?? []).flatMap(
          (part: IAutoMovieMotionHumanPreparedPart) => part.inputs,
        )
      : [];
  const posture: IHumanLimbBeneath | undefined =
    holds.some(({ track }: IHold): boolean => track.type === "posture")
      ? { limb, goal: prepareHumanLimbBeneathGoal(context, { limb }) }
      : undefined;
  const goals: IHumanLimbBeneath[] = holds.map(
    ({ track }: IHold): IHumanLimbBeneath => {
      if (track.type === "posture") return posture!;
      const input: IAutoMovieMotionHumanPreparedInput | undefined =
        track.input === undefined
          ? undefined
          : inputs.find(
              (input: IAutoMovieMotionHumanPreparedInput): boolean =>
                input.name === track.input,
            );
      const hold: Omit<IHumanLimbBeneath, "goal"> = {
        limb,
        track,
        ...(input === undefined ? {} : { input }),
      };
      return { ...hold, goal: prepareHumanLimbBeneathGoal(context, hold) };
    },
  );
  return (t: number): IHumanLimbBeneath | undefined => {
    // Later writers take precedence. Earlier goals cannot affect the result
    // once the first active writer in reverse order has been found.
    for (let index: number = holds.length - 1; index >= 0; --index)
      if (holds[index]!.held(t)) return goals[index]!;
    return undefined;
  };
}
