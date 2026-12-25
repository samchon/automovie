import type {
  IAutoMovieStagedBody,
  IAutoMovieStagedCurve,
  IAutoMovieStagedMotion,
} from "@automovie/interface";

/**
 * List the bodies that move by themselves: one of their coordinates or their own
 * root changes in the motion. What another body holds goes where that one goes.
 *
 * Only the stored coefficients are read, once for a motion, so a person, a horse
 * and an excavator count alike and a floor or a wall does not.
 */
export function listMovingBodies(
  { bodies, curves }: Pick<IAutoMovieStagedMotion, "bodies" | "curves">,
): readonly IAutoMovieStagedBody[] {
  function moves(at: number): boolean {
    const curve: IAutoMovieStagedCurve | undefined = curves[at];
    if (!curve) return false;
    const { coefficients, width, repeats }: IAutoMovieStagedCurve = curve;
    return repeats?.rise.some((value): boolean => value !== 0) === true ||
      coefficients.some((value, i): boolean =>
        value !== (i % 4 === 0 ? coefficients[i % (4 * width)] : 0));
  }
  return bodies.filter(({ coordinates, placements }): boolean =>
    coordinates.some(moves) ||
    placements.some((placement): boolean =>
      placement.type === "free" && (moves(placement.place) || moves(placement.attitude))));
}
