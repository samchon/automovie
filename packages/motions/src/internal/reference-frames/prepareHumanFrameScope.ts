import type { IAutoMovieMotionHumanActionContext } from "@automovie/interface";

import type { HumanFrameBefore } from "./HumanFrameBefore";
import type { HumanFrameDelay } from "./HumanFrameDelay";
import type { IHumanFrameEntityReader } from "./IHumanFrameEntityReader";
import type { IHumanFrameScope } from "./IHumanFrameScope";
import { prepareFirstHumanBinding } from "./prepareFirstHumanBinding";
import { prepareHumanFrameScopeActing } from "./prepareHumanFrameScopeActing";
import { prepareHumanFrameScopeOther } from "./prepareHumanFrameScopeOther";

/**
 * The entities an action context sees, as the engine's frame reader takes them
 * (`IAutoMovieMotionEntityReader.IScope`): the acting performer, read on its
 * own posture so far, and every other performer and prop through the context's
 * readers. Reads take film seconds, as every entity reader does.
 *
 * The acting performer's posture at an action second is the `before` reader's,
 * else the carrier's for an overlay, else the entry posture held still. Its
 * frame leaves can take the posture reader from the timed input. The carrier
 * supplies its root sample when it carries the actor's posture. Other rates
 * are differentiated centrally by the engine.
 * Parameter context: The occurrence's context.
 * Returns: The scope on a posture so far.
 */
export function prepareHumanFrameScope(
  context: IAutoMovieMotionHumanActionContext,
  delay: HumanFrameDelay = 0,
): (before?: HumanFrameBefore) => IHumanFrameScope {
  return (before?: HumanFrameBefore): IHumanFrameScope => {
    const actor: () => IHumanFrameEntityReader =
      prepareFirstHumanBinding(() =>
        prepareHumanFrameScopeActing(context, before),
      );
    return {
      actor: context.subject,
      reader: (entity: string): IHumanFrameEntityReader =>
        entity === context.subject
          ? actor()
          : prepareHumanFrameScopeOther(context, entity, delay),
    };
  };
}
