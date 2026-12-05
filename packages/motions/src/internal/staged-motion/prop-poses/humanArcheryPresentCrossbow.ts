import type {
  IAutoMovieAffordance,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanLexiconParams,
  IAutoMovieMotionHumanWeaponPresent,
} from "@automovie/interface";
import { AutoMovieMotionHumanActionRow } from "../../../law/AutoMovieMotionHumanActionRow";
import { humanWeaponPresentPresent } from "./HumanWeaponPresent";

/**
 * Present the crossbow at the cheek with the prop's fixed rail mark.
 */
export const humanArcheryPresentCrossbow: IAutoMovieMotionHumanActionLaw<
  IAutoMovieMotionHumanLexiconParams["archery"]["presentCrossbow"]
> = {
  ...AutoMovieMotionHumanActionRow.of(
    "presentCrossbow",
    humanWeaponPresentPresent,
    {
      anchor: "cheek",
    },
  ),
  plan: (
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanWeaponPresent.IPresent>,
  ): IAutoMovieMotionHumanActionPlan =>
    humanWeaponPresentPresent.plan({
      ...context,
      params: crossbowMarks(context),
    }),
  demands: (
    ahead: IAutoMovieMotionHumanActionLaw.IAhead<IAutoMovieMotionHumanWeaponPresent.IPresent>,
  ): readonly IAutoMovieMotionHumanActionLaw.IDemand[] =>
    humanWeaponPresentPresent.demands!({
      ...ahead,
      params:
        ahead.grip.prop === ahead.params.gun
          ? crossbowMarks(ahead)
          : ahead.params,
    }),
};

/**
 * The alternatives of `CrossbowMarksContext`'s site.
 */
type CrossbowMarksContext = "params" | "prop";

/**
 * Read the modeled presentation marks when the caller leaves them open.
 * Planning and grasp prediction see the same defaults.
 */
function crossbowMarks(
  context: Pick<
    IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanWeaponPresent.IPresent>,
    CrossbowMarksContext
  >,
): IAutoMovieMotionHumanWeaponPresent.IPresent {
  const params: IAutoMovieMotionHumanWeaponPresent.IPresent = context.params;
  if (
    params.gun === undefined ||
    (params.tip !== undefined && params.edge !== undefined)
  )
    return params;

  const marks: readonly IAutoMovieAffordance[] =
    context.prop(params.gun).prop.affordances ?? [];
  if (
    !marks.some(
      (a: IAutoMovieAffordance): boolean =>
        a.id === "rail" && a.kind === "socket",
    )
  )
    return params;
  return {
    ...params,
    tip: params.tip ?? "rail",
    ...(params.edge === undefined &&
    marks.some(
      (a: IAutoMovieAffordance): boolean =>
        a.id === "rest" && a.kind === "surface",
    )
      ? { edge: "rest" }
      : {}),
  };
}
