import {
  AutoMovieEngineValidation,
  AutoMovieEngineViolationCollector,
} from "@automovie/engine";
import type { IAutoMovieConstraintViolation } from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { collectDeclaredIds } from "../../../../../packages/engine/src/internal/validation-shared/collectDeclaredIds";

/**
 * `collectDeclaredIds` gathers the declared ids and reports each repeat at the
 * record that repeats it; `validateDeclaredReferences` reports each reference
 * that resolves to no declared id and each repeated reference, at its index.
 * The two are the declare-then-refer pair every built record uses.
 *
 * Scenarios:
 *
 * 1. Records `a, b, a` declare {a, b} and report the second `a` at `[2].id`.
 * 2. References `a, x, a` against {a, b} report `x` unresolved at `[1]` and the
 *    second `a` duplicated at `[2]`.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Covers collecting declared identities and locating repeated or unresolved references.
 * @evidence contracts/development/testing.md#behavioral-verification Calls the declaration collector and validateDeclaredReferences on fixed identifier arrays and compares exact findings.
 * @evidence contracts/development/testing.md#independent-expectations In a, b, a only the last a repeats. In a, x, a, x is absent from the declared set and the last a is duplicated. The expected indices follow those input positions.
 */
export function test_engine_validation_declared_ids(): void {
  function read(collector: AutoMovieEngineViolationCollector): string[][] {
    return collector.items.map(
      (item: IAutoMovieConstraintViolation): string[] => [
        item.path,
        item.expected,
      ],
    );
  }
  const declared: AutoMovieEngineViolationCollector =
    new AutoMovieEngineViolationCollector();
  const ids: Set<string> = collectDeclaredIds(
    [{ id: "a" }, { id: "b" }, { id: "a" }],
    "$input.rooms",
    "room",
    declared,
  );
  TestValidator.equals(
    "declared ids and the repeat",
    { ids: [...ids], findings: read(declared) },
    {
      ids: ["a", "b"],
      findings: [["$input.rooms[2].id", 'room id "a" must be unique']],
    },
  );
  const referred: AutoMovieEngineViolationCollector =
    new AutoMovieEngineViolationCollector();
  AutoMovieEngineValidation.validateDeclaredReferences(
    ["a", "x", "a"],
    ids,
    "$input.links",
    "room",
    referred,
  );
  TestValidator.equals("unresolved and repeated references", read(referred), [
    ["$input.links[1]", 'room "x" does not resolve'],
    ["$input.links[2]", 'room "a" is duplicated'],
  ]);
}
