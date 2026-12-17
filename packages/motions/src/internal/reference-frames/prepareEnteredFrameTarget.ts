import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";

import type { EntityStage } from "./EntityStage";
import type { HumanFrameAtResult } from "./HumanFrameAtResult";
import type { IEntityBinding } from "./IEntityBinding";
import type { IEntityReader } from "./IEntityReader";
import type { IHumanFrameScope } from "./IHumanFrameScope";
import { prepareFrameTargetTransform } from "./prepareFrameTargetTransform";
import { prepareHumanFrameScope } from "./prepareHumanFrameScope";
import { readWorldFrameTarget } from "./readWorldFrameTarget";

/**
 * Hold a frame where it is as the action is entered.
 *
 * The performer is read on the posture it enters with, and everything else at
 * the action's first film second.
 */
export function prepareEnteredFrameTarget(
  context: IAutoMovieMotionHumanActionContext,
  of: EntityStage,
): EntityStage {
  return ({ delay }: IEntityBinding): IEntityReader => {
    const before = (): IAutoMovieMotionHumanPosture => context.entry.posture;
    const scope: IHumanFrameScope = prepareHumanFrameScope(context, delay)(
      before,
    );
    const read: HumanFrameAtResult = prepareFrameTargetTransform(
      scope,
      of({ before, scope, delay }),
    );
    let entered: ReturnType<HumanFrameAtResult> | undefined;
    return readWorldFrameTarget((): ReturnType<HumanFrameAtResult> => {
      if (entered?.success !== true) entered = read(context.offset);
      return entered;
    });
  };
}
