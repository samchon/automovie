import type {
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanEntryState,
} from "@automovie/interface";

/*
 * The base a body is on as it leaves an action at a share of it.
 * Parameter props: The action's declared base, the base it was entered on, the
 * supports open at the instant and the share of the action reached.
 * Returns: The base the next action is entered on.
 */
export function readHumanBaseAfter(
  props: IAutoMovieMotionHumanBase.IAfterProps,
): IAutoMovieMotionHumanBase {
  if (props.declared !== undefined && props.share >= 1 - 1e-9)
    return props.declared;
  const shown: IAutoMovieMotionHumanBase.Kind = props.supports.some(
    (s: IAutoMovieMotionHumanEntryState.ISupport): boolean =>
      s.kind === "seat",
  )
    ? "seated"
    : props.supports.some(
          (s: IAutoMovieMotionHumanEntryState.ISupport): boolean =>
            s.kind === "lie",
        )
      ? "lying"
      : props.supports.some(
            (s: IAutoMovieMotionHumanEntryState.ISupport): boolean =>
              s.kind === "bear" &&
              (s.part === "leftLowerLeg" || s.part === "rightLowerLeg"),
          )
        ? "kneeling"
        : "standing";
  if (props.declared?.kind === shown) return props.declared;

  // A base no contact shows (kneeling, crouched, leaning, hanging) is kept
  // by an action that declares none while the feet still bear.
  if (
    props.entered.kind === shown ||
    (props.declared === undefined &&
      shown === "standing" &&
      props.entered.kind !== "seated" &&
      props.entered.kind !== "lying")
  )
    return props.entered;
  return { kind: shown };
}
