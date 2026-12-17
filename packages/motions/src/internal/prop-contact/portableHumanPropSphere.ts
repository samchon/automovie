import type {
  IAutoMovieMotionHumanProp,
  IAutoMoviePhysicalShapeSphere,
} from "@automovie/interface";

/** The sole sphere of a portable prop available for rigid ball flight. */
export function portableHumanPropSphere(
  prop: IAutoMovieMotionHumanProp,
): IAutoMoviePhysicalShapeSphere | undefined {
  const shape = prop.shapes?.[0];
  return prop.shapes?.length === 1 && shape?.kind === "sphere" &&
    prop.fixed !== true && prop.worn === undefined && prop.motion === undefined
    ? shape
    : undefined;
}
