import type { AutoMovieStagingUnit } from "@automovie/interface";
import assert from "node:assert/strict";

import { drawActs } from "./drawActs";
import { listMissed } from "./listMissed";
import { stageMoments } from "./stageMoments";

/** Retain the original declaration indices independently of the returned report. */
export function drawForMisses(input: Parameters<typeof drawActs>[0]) {
  return { ...drawActs(input), declared: [...stageMoments(input.seconds), ...input.statements] };
}

/** Require only the named misses, in report order, and their individual worst findings. */
export function assertOnlyMissed(
  { played, errors, warnings, declared }: ReturnType<typeof drawForMisses>,
  unit: AutoMovieStagingUnit,
  severity: "error" | "warning",
  ...paths: [string, ...string[]]
): void {
  assert.deepEqual(listMissed(played), paths, "missed statements");
  const findings = severity === "error" ? errors : warnings;
  const unexpectedWarnings = warnings.filter(({ kind }) => kind !== "range");
  if (severity === "error") assert.deepEqual(unexpectedWarnings, [], "unexpected warnings");
  else assert.deepEqual(errors, [], "unexpected errors");
  assert.equal(findings.length, paths.length, "missed finding count");
  const missed = played.report.statements.filter(({ answers }) => answers.some(({ outcome }) => outcome.type !== "met"));
  for (const [position, path] of paths.entries()) {
    const row = missed[position];
    assert.ok(row, `no statement ${path}`);
    const nonMet = row.answers.filter(({ outcome }) => outcome.type !== "met");
    assert.ok(nonMet.length > 0, `no non-met answer at ${path}`);
    let largest = 0;
    for (const [index, answer] of nonMet.entries()) {
      const { outcome, part, worst } = answer;
      assert.ok(outcome.type === "nearest" || outcome.type === "impossible",
        `unexpected ${outcome.type} answer ${index} at ${path}`);
      assert.equal(outcome.remains.unit, unit, `unit of answer ${index} at ${path}`);
      assert.ok(Number.isFinite(outcome.remains.value) && outcome.remains.value > 0, `residual of answer ${index} at ${path}: ${outcome.remains.value}`);
      assert.ok(worst !== null && Number.isFinite(worst), `worst instant of answer ${index} at ${path}: ${worst}`);
      assert.ok(part === null || typeof part === "string", `part of answer ${index} at ${path}`);
      assert.ok(answer.interval.start <= worst && worst <= answer.interval.end, "worst outside interval");
      assert.equal(row.wish === true || answer.wish === true, severity === "warning", "wish status");
      largest = Math.max(largest, outcome.remains.value);
    }
    const finding = findings[position]!;
    assert.deepEqual([finding.kind, finding.severity, finding.value], ["missed", severity, largest], path);
    const subject = /^The \S+ (.+?) (?:is missed by |cannot be met by any motion: )/.exec(finding.reason);
    assert.equal(subject?.[1], path, "missed finding subject");
    assert.deepEqual(row.statement.passes, [], "unexpected pass");
    let scope: readonly (typeof declared)[number][] = declared;
    const segments: (string | number)[] = [];
    for (const id of path.split("/")) {
      const index = scope.findIndex((one) => one.id === id);
      assert.ok(index >= 0, path);
      segments.push("statements", index);
      const one = scope[index]!;
      scope = one.type === "group" ? one.statements : [];
    }
    assert.deepEqual(finding.segments, segments, "missed finding segments");
    const expected = segments.map((part) => typeof part === "number" ? `[${part}]` : "." + part).join("");
    assert.equal(finding.path, "$" + expected, "missed finding path");
    assert.ok(nonMet.some(({ part, worst, outcome, interval }) =>
      (outcome.type === "nearest" || outcome.type === "impossible") &&
      outcome.remains.value === largest &&
      finding.reason.includes(`${largest} ${unit}`) &&
      finding.reason.includes(`This concerns ${part ?? "the whole"} from ${interval.start} s to ${interval.end} s, most at ${worst} s.`)),
    `wrong answer witness for ${path}`);
  }
}
