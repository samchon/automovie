import type { IAutoMovieVector3 } from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import {
  solveQuadrupedSupportPlane,
} from "../../../../../packages/archetypes/src/internal/quadruped-footing/solveQuadrupedSupportPlane";
import { vclose } from "../../internal/vclose";

/** Eight rounding steps at magnitude at most two determine each mapped coordinate. */
const PLANE_TOLERANCE: number = 16 * Number.EPSILON;

/**
 * `solveQuadrupedSupportPlane` solves a limb in the plane through the root and
 * the lateral ankle: the planar solver is given the root, the ankle's depth
 * below the in-plane span and the ankle's z, and each solved point is mapped
 * back along the span by its drop fraction, the last being the ankle itself.
 *
 * Scenarios:
 *
 * 1. Root (0, 2, 0) and ankle (1, 0, 0.5) have span sqrt 5. The planar target is
 *    (0, 2 - sqrt 5, 0.5). Solved points at drop 0 and half the span map to
 *    (0, 2, z) and (0.5, 1, z), and the last is the ankle.
 * 2. A root at the ankle is refused.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Explains the planar solve request, rigid mapping back into three dimensions and degenerate root refusal.
 * @evidence contracts/development/testing.md#behavioral-verification Calls the actual support-plane adaptor with an authored planar-solver witness. Checks the target passed to the witness, reconstructed points and the final ankle.
 * @evidence contracts/development/testing.md#independent-expectations The horizontal and vertical offsets of one and two form a span of `sqrt(5)`. Half its drop gives X 0.5 and Y 1. A coincident root and ankle leave no span.
 */
export function test_archetypes_internal_support_plane(): void {
  const root: IAutoMovieVector3 = { x: 0, y: 2, z: 0 };
  const ankle: IAutoMovieVector3 = { x: 1, y: 0, z: 0.5 };
  const span: number = Math.sqrt(5);
  const targets: IAutoMovieVector3[] = [];
  const solved: IAutoMovieVector3[] = solveQuadrupedSupportPlane(
    root,
    ankle,
    (planar: IAutoMovieVector3): IAutoMovieVector3[] => {
      targets.push(planar);
      return [
        { x: 0, y: 2, z: 7 },
        { x: 0, y: 2 - span / 2, z: 8 },
        { x: 0, y: 2 - span, z: 9 },
      ];
    },
  );
  TestValidator.predicate(
    "the planar target",
    targets.length === 1 &&
      vclose(targets[0]!, { x: 0, y: 2 - span, z: 0.5 }, PLANE_TOLERANCE),
  );
  TestValidator.predicate(
    "the mapped points",
    solved.length === 3 &&
      vclose(solved[0]!, { x: 0, y: 2, z: 7 }, PLANE_TOLERANCE) &&
      vclose(solved[1]!, { x: 0.5, y: 1, z: 8 }, PLANE_TOLERANCE),
  );
  TestValidator.equals("the ankle", solved[2], ankle);
  TestValidator.error("a degenerate plane", (): unknown =>
    solveQuadrupedSupportPlane(root, root, (): IAutoMovieVector3[] => []),
  );
}
