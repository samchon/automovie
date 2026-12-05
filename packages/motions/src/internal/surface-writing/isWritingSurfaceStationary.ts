import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPropReader,
} from "@automovie/interface";

/**
 * Whether a surface prop is stationary for a stroke: fixed in the scene, or
 * held at entry by the hand that does not stroke, which holds still.
 * Parameter context: The action's context.
 * Parameter on: The surface prop's subject.
 * Parameter side: The stroking hand.
 * Returns: Whether the surface may carry the stroke.
 */
export function isWritingSurfaceStationary(
  context: IAutoMovieMotionHumanActionContext<object>,
  on: string,
  side: AutoMovieHumanSide,
): boolean {
  const support: IAutoMovieMotionHumanPropReader = context.prop(on);
  const other: AutoMovieHumanSide = side === "left" ? "right" : "left";
  return (
    (support.prop.fixed === true || context.entry.holds[other] === on) &&
    context.entry.holds[side] !== on &&
    support.prop.motion === undefined &&
    !(support.prop.hasArticulations ?? support.prop.articulate !== undefined)
  );
}
