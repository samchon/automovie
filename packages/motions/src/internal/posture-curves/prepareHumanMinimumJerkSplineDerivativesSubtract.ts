import type { PrepareHumanMinimumJerkSplineDerivativesBlock as Block } from "./PrepareHumanMinimumJerkSplineDerivativesBlock";

/**
 * The difference of two blocks.
 */
export function prepareHumanMinimumJerkSplineDerivativesSubtract(
  a: Block,
  b: Block,
): Block {
  return [
    [a[0][0] - b[0][0], a[0][1] - b[0][1]],
    [a[1][0] - b[1][0], a[1][1] - b[1][1]],
  ];
}
