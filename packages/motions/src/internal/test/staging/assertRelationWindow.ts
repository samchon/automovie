import assert from "node:assert/strict";

import type { IPlayedActs } from "./IPlayedActs";
import { assertNear } from "./assertNear";

/** Check one contact through its report, compiled span and both sides of each change. */
export function assertRelationWindow(played: Required<IPlayedActs>, path: string, start: number, end: number): void {
  const indices = played.motion.relations.flatMap(({ statement }, index) => statement.path.join("/") === path ? [index] : []);
  assert.equal(indices.length, 1, path);
  const index = indices[0]!;
  const { interval } = played.motion.relations[index]!;
  assertNear(interval.start, start, path + " begins", 1e-9);
  assertNear(interval.end, end, path + " ends", 1e-9);
  const row = played.report.statements.find(({ statement }) => statement.path.join("/") === path);
  assert.ok(row && row.answers.length > 0, path);
  assert.ok(row.answers.every(({ outcome }) => outcome.type === "met"), JSON.stringify(row));
  assert.ok(row.answers.some((answer) => answer.interval.start === interval.start && answer.interval.end === interval.end), path);
  const active = (second: number, side: "left" | "right", expected: boolean): void => {
    const sample = played.reader.read({ second, side });
    assert.equal(sample.relations.includes(index), expected, `${path} at ${second} on the ${side}`);
  };
  if (interval.start > played.motion.interval.start) active(interval.start, "left", false);
  active(interval.start, "right", true);
  active((interval.start + interval.end) / 2, "right", true);
  active(interval.end, "left", true);
  if (interval.end < played.motion.interval.end) active(interval.end, "right", false);
}
