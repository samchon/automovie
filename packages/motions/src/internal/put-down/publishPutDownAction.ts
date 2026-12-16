import type { IAutoMovieMotionHumanActionContext } from "@automovie/interface";

import type { custodyPreparePutDown } from "../custody/custodyPreparePutDown";
import { PUT_DOWN_CUTS } from "./PUT_DOWN_CUTS";
import { compilePutDownAction } from "./compilePutDownAction";

/** Bind an admitted route to its release cuts and publish findings in stage order. */
export function publishPutDownAction(
  context: IAutoMovieMotionHumanActionContext,
  staged: ReturnType<typeof custodyPreparePutDown>,
): ReturnType<typeof compilePutDownAction> {
  if (!staged.success) return staged;
  const prepared: ReturnType<typeof compilePutDownAction> = compilePutDownAction(context, {
    summaries: [staged.value.phases],
    parts: [staged.value.base],
    tails: [staged.value.parts],
    decisive: staged.value.decisive,
    interrupts: PUT_DOWN_CUTS,
  });
  return staged.warnings === undefined
    ? prepared
    : {
        ...prepared,
        warnings: [...staged.warnings, ...(prepared.warnings ?? [])],
      };
}
