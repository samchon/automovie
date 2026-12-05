import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanLexiconParams,
} from "@automovie/interface";
import { AutoMovieMotionHumanActionRow } from "../../../law/AutoMovieMotionHumanActionRow";
import { AutoMovieMotionHumanRefusal } from "../../../law/AutoMovieMotionHumanRefusal";
import { stagedPropFireLaw } from "./HumanWeaponPresent";
import { prepareHumanArcheryCue } from "./prepareHumanArcheryCue";

/**
 * Play the crossbow cue and transfer the named bolt to its continuation.
 */
export const humanArcheryShootCrossbow: IAutoMovieMotionHumanActionLaw<
  IAutoMovieMotionHumanLexiconParams["archery"]["shootCrossbow"]
> = {
  ...AutoMovieMotionHumanActionRow.of(
    "shootCrossbow",
    stagedPropFireLaw,
    {},
  ),
  plan: (
    context: IAutoMovieMotionHumanActionContext<
      IAutoMovieMotionHumanLexiconParams["archery"]["shootCrossbow"]
    >,
  ): IAutoMovieMotionHumanActionPlan => {
    const { continuation, gun, shot } = context.params;
    if (continuation === undefined)
      return stagedPropFireLaw.plan(context);
    if (
      shot !== undefined ||
      (gun !== undefined && gun !== continuation.source)
    )
      throw new AutoMovieMotionHumanRefusal({
        kind: "parameter",
        axis: "continuation",
        value: continuation.prop,
        reason:
          "the staged hand-off must identify a single source and destination",
        fix: "use continuation with the depicted crossbow and omit shot",
      });
    return prepareHumanArcheryCue(context, continuation, true);
  },
};
