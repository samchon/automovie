import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPreparedLimb,
} from "@automovie/interface";

import type { IHumanBeneathLimbKey } from "./IHumanBeneathLimbKey";
import type { IHumanBeneathLimbKeys } from "./IHumanBeneathLimbKeys";
import type { IHumanLimbKey } from "../../compose/prepared/IHumanLimbKey";
import { prepareFitHumanBeneathKey } from "./prepareFitHumanBeneathKey";
import { prepareHumanLimbTrack } from "../../compose/prepared/prepareHumanLimbTrack";

/*
 * A limb track whose keys are each fitted once on the body beneath at that key,
 * taking the swivel the part beneath holds there unless the goal declares a
 * pole.
 */
export function prepareHumanBeneathLimbTrack(
  context: IAutoMovieMotionHumanActionContext,
  props: Omit<IHumanBeneathLimbKeys, "keys">,
): (
  keys: readonly IHumanBeneathLimbKey[],
) => IAutoMovieMotionHumanPreparedLimb {
  const fit: (key: IHumanBeneathLimbKey) => IHumanLimbKey =
    prepareFitHumanBeneathKey(context, props);
  return (
    keys: readonly IHumanBeneathLimbKey[],
  ): IAutoMovieMotionHumanPreparedLimb =>
    prepareHumanLimbTrack({
      start: props.start,
      end: props.end,
      ...(props.weight === undefined ? {} : { weight: props.weight }),
      body: context.body,
      limb: props.limb,
      ...(props.input === undefined ? {} : { input: props.input.name }),
      keys: keys.map(fit),
      ...(context.work === undefined ? {} : { work: context.work }),
      command: props.command,
    });
}
