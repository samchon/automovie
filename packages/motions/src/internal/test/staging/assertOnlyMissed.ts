import type { AutoMovieStagingUnit } from "@automovie/interface";
import assert from "node:assert/strict";

import type { drawActs } from "./drawActs";
import { listMissed } from "./listMissed";

/**
 * Require the exact intended missed statements, ordered non-met answers, and matching findings.
 *
 * The list of non-met statement paths must equal the given paths. For each path, every non-met
 * answer in report order must be a nearest or impossible outcome of the unit with a positive
 * residual and a finite worst instant, and at least one missed finding must name that path.
 * Every compiler error must be a missed finding naming an intended path; every warning must be
 * a missed finding naming an intended path or a range warning naming an intended statement.
 */
export function assertOnlyMissed(
  { played, errors, warnings }: ReturnType<typeof drawActs>,
  unit: AutoMovieStagingUnit,
  ...paths: [string, ...string[]]
): void {
  assert.deepEqual([...listMissed(played)].sort(), [...paths].sort(), "missed statements");
  const names = (reason: string): boolean => paths.some((path) => reason.includes(path));
  for (const path of paths) {
    const row = played.report.statements.find(({ statement }) => statement.path.join("/") === path);
    assert.ok(row, `no statement ${path}`);
    const nonMet = row.answers.filter(({ outcome }) => outcome.type !== "met");
    assert.ok(nonMet.length > 0, `no non-met answer at ${path}`);
    for (const [index, answer] of nonMet.entries()) {
      const { outcome, part, worst } = answer;
      assert.ok(outcome.type === "nearest" || outcome.type === "impossible",
        `unexpected ${outcome.type} answer ${index} at ${path}`);
      assert.equal(outcome.remains.unit, unit, `unit of answer ${index} at ${path}`);
      assert.ok(outcome.remains.value > 0, `residual of answer ${index} at ${path}: ${outcome.remains.value}`);
      assert.ok(worst !== null && Number.isFinite(worst), `worst instant of answer ${index} at ${path}: ${worst}`);
      assert.ok(part === null || typeof part === "string", `part of answer ${index} at ${path}`);
    }
    assert.ok([...errors, ...warnings].some(({ kind, reason }) => kind === "missed" && reason.includes(path)),
      `no missed finding names ${path}`);
  }
  for (const { kind, reason } of errors) {
    assert.ok(kind === "missed", `unrelated compiler error: ${kind}: ${reason}`);
    assert.ok(names(reason), `unrelated missed error: ${reason}`);
  }
  for (const { kind, reason } of warnings) {
    assert.ok(kind === "missed" || kind === "range", `unrelated compiler warning: ${kind}: ${reason}`);
    assert.ok(names(reason), `unrelated ${kind} warning: ${reason}`);
  }
}
