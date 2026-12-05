import type { IAutoMovieMotionHumanActionContext } from "@automovie/interface";

import type { IFollowSource } from "./IFollowSource";
import type { IFollowWindow } from "./IFollowWindow";
import type { IPreparedStepFollow } from "./IPreparedStepFollow";
import { prepareStepFollowSource } from "../prepared-track-sampling/prepareStepFollowSource";

/** Admit an actor's own native gait before selecting its events or placing it. */
export function prepareNativeStepFollow(
  context: IAutoMovieMotionHumanActionContext,
  props: Omit<IFollowWindow, "partner" | "anchor" | "source"> & { anchor: string; source: IFollowSource },
): IPreparedStepFollow {
  return prepareStepFollowSource(
    context,
    props,
    props.source,
    context.subject,
    () => context.body,
  );
}
