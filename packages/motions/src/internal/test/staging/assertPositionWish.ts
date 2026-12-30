import assert from "node:assert/strict";

import type { IPlayedActs } from "./IPlayedActs";
import { assertNear } from "./assertNear";

/** A position with open attitude asks for all three translations over the same window. */
export function assertPositionWish(played: IPlayedActs, path: string, start: number, end: number = start): void {
  const row = played.report.statements.find(({ statement }) => statement.path.join("/") === path);
  assert.ok(row?.wish, path);
  assert.deepEqual(row.answers.map(({ part }) => part), ["x", "y", "z"], path);
  for (const { part, interval, outcome } of row.answers) {
    assert.equal(outcome.type, "met", path + " " + part);
    assertNear(interval.start, start, path + " start", 1e-6);
    assertNear(interval.end, end, path + " end", 1e-6);
  }
}
