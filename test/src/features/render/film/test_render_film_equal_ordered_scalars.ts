import { TestValidator } from "@nestia/e2e";

import { equalOrderedScalars } from "../../../../../packages/render/src/internal/production-admission/equalOrderedScalars";

/**
 * `equalOrderedScalars` compares ordered scalar lists position by position with
 * `Object.is`: same length, same order, same scalar type.
 *
 * Scenarios:
 *
 * 1. ["front-left", "front-right"] equals itself.
 * 2. Reordered labels, a shorter list, 1 against "1" and +0 against −0 differ.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Compares scalar lists in order using exact scalar type and signed-zero identity.
 * @evidence contracts/development/testing.md#behavioral-verification Calls list comparison on equal and reordered labels, different lengths, number versus text, and signed zeros.
 * @evidence contracts/development/testing.md#independent-expectations Literal booleans for these inputs distinguish ordered Object.is semantics from coercion or simple numeric equality.
 */
export function test_render_film_equal_ordered_scalars(): void {
  TestValidator.predicate(
    "equal labels",
    equalOrderedScalars(
      ["front-left", "front-right"],
      ["front-left", "front-right"],
    ),
  );
  TestValidator.predicate(
    "reordered labels",
    !equalOrderedScalars(["a", "b"], ["b", "a"]),
  );
  TestValidator.predicate(
    "a shorter list",
    !equalOrderedScalars(["a", "b"], ["a"]),
  );
  TestValidator.predicate(
    "a number and its text",
    !equalOrderedScalars([1], ["1"]),
  );
  TestValidator.predicate("signed zeros", !equalOrderedScalars([0], [-0]));
}
