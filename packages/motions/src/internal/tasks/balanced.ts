import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanAuthoring,
  IAutoMovieMotionHumanBalance,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanWipe,
} from "@automovie/interface";

import { AutoMovieMotionHumanAuthoring } from "../../primitives/human/authoring/pose/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanBalance } from "../../primitives/human/authoring/balance/AutoMovieMotionHumanBalance";
import { readBalanceWindow } from "../law/human-physics/readBalanceWindow";
import { withContactWarnings } from "../partner-contact/withContactWarnings";
import { bound } from "./bound";

/**
 * The authored balance, kept by its part from the palm's landing to its lift
 * or the author's own events; none unless the author asks.
 */
export function balanced(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanWipe.IParams>,
  phases: IAutoMovieMotionHumanPhases<string>,
  arm: IAutoMovieMotionHumanPreparedPart,
): Pick<IAutoMovieMotionHumanAuthoring.IPrepareResult, "parts" | "balanceWindow"> {
  const balance: IAutoMovieMotionHumanBalance | undefined =
    context.params.balance;
  if (balance === undefined) return { parts: [] };
  const start: ReturnType<typeof bound> = bound(
    balance.from,
    "strokeStart",
    "balance.from",
  );
  const end: ReturnType<typeof bound> = bound(
    balance.to,
    "strokeEnd",
    "balance.to",
  );
  if (!start.success || !end.success)
    return {
      parts: [
        ...(start.success ? [] : [start]),
        ...(end.success ? [] : [end]),
      ],
    };
  const window: ReturnType<typeof readBalanceWindow> = readBalanceWindow(
    context.params,
    {
      balance: {
        by: "hips",
        from: { event: start.value },
        to: { event: end.value },
      },
    },
    context.offset,
    { end: phases.end, events: [] },
    context.time,
    (): ReturnType<typeof phases.events> => phases.events(),
  );
  if (!window.success) return { parts: [window] };
  if (window.value === null) return { parts: [], balanceWindow: null };
  const kept: ReturnType<typeof AutoMovieMotionHumanBalance.keep> = withContactWarnings(
    AutoMovieMotionHumanBalance.keep(
      AutoMovieMotionHumanAuthoring.over(context, [arm]),
      { window: window.value },
    ),
    window,
  );
  return kept.success
    ? { parts: [kept], balanceWindow: window.value }
    : { parts: [kept] };
}
