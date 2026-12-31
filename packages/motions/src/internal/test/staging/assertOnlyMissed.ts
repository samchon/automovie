import type { AutoMovieStagingUnit } from "@automovie/interface";
import assert from "node:assert/strict";

import type { drawActs } from "./drawActs";
import { listMissed } from "./listMissed";

/**
 * Require the exact intended missed statement and unit, rejecting unrelated misses or findings.
 *
 * The list of non-met statement paths must equal the given paths, every listed statement must
 * carry a nearest or impossible outcome of the unit with a positive residual, and every compiler
 * finding must be a missed finding or a range warning; any other kind of error fails as an
 * unrelated substitute. A missed finding may also accompany a statement whose final answer is met.
 */
export function assertOnlyMissed(
  { played, errors, warnings }: ReturnType<typeof drawActs>,
  unit: AutoMovieStagingUnit,
  ...paths: [string, ...string[]]
): void {
  assert.deepEqual([...listMissed(played)].sort(), [...paths].sort(), "missed statements");
  for (const { statement, answers } of played.report.statements) {
    if (!paths.includes(statement.path.join("/"))) continue;
    const missed = answers.filter(({ outcome }) =>
      (outcome.type === "nearest" || outcome.type === "impossible") &&
      outcome.remains.unit === unit && outcome.remains.value > 0);
    assert.ok(missed.length > 0, `Expected a miss in ${unit} at ${statement.path.join("/")}`);
  }
  for (const { kind, reason } of errors)
    assert.ok(kind === "missed", `unrelated compiler error: ${kind}: ${reason}`);
  for (const { kind, reason } of warnings)
    assert.ok(kind === "missed" || kind === "range", `unrelated compiler warning: ${kind}: ${reason}`);
}
