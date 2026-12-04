import { HUMAN_PATH_PARAMETERIZATION_INITIAL_X } from "../../internal/path-timing/HUMAN_PATH_PARAMETERIZATION_INITIAL_X";
import { HUMAN_SEIDEL_REL_TOLERANCE } from "../../internal/sequential-convex/HUMAN_SEIDEL_REL_TOLERANCE";

/*
 * The shortest grid interval the knot timing's refinement makes over a piece
 * of length S in s: the larger of two resolution floors, below which an
 * interval's excess is the arithmetic's and not the motion's.
 *
 * - The path's: at a rest end the quintic's rate grows as (s / S)², so within
 *   √ε S of the end it is at rounding level against its peak, and the path
 *   does not move there to the precision of its own parameter.
 * - The stage programs': each TOPP-RA stage weighs the path acceleration by 2 Δ
 *   against the squared path velocity, bounded by
 *   `HUMAN_PATH_PARAMETERIZATION_INITIAL_X` (100), and the two-variable solver
 *   refuses a row whose coefficient falls under `HUMAN_SEIDEL_REL_TOLERANCE`
 *   (1e-10) of its bound (toppra's Seidel solver), so an interval under
 *   1e-10 · 100 / 2 = 5e-9 leaves its stages unresolved and the backward pass
 *   infeasible.
 *
 * An interval at the floor is accepted whatever its excess: at a rest end it
 * lasts a sub-frame instant.
 * Parameter length: The piece's length in s.
 * Returns: The floor, in s.
 */
export function floorHumanKnotTiming(length: number): number {
  return Math.max(
    Math.sqrt(Number.EPSILON) * length,
    (HUMAN_SEIDEL_REL_TOLERANCE * HUMAN_PATH_PARAMETERIZATION_INITIAL_X[1]) / 2,
  );
}
