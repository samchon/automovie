import type { IAutoMovieMotionHumanActionContext } from "@automovie/interface";
import { createHumanMotionAbort } from "../../human-refusal-diagnostics/humanMotionAbort";


/** Report why a performer cannot share this level-ground gait. */
export function unsupported(context: IAutoMovieMotionHumanActionContext, reason: string): never {
  throw createHumanMotionAbort({
    kind: "base",
    axis: "pair",
    value: context.subject,
    reason,
    fix: "use a complete native straight walk on an open level world floor",
  });
}
