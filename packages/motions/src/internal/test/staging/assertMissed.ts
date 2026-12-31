import type { AutoMovieStagingUnit } from "@automovie/interface";
import assert from "node:assert/strict";

import type { drawActs } from "./drawActs";

/** Require a measured miss on a named statement, including a goal that may yield. */
export function assertMissed(
  { played, errors }: ReturnType<typeof drawActs>,
  unit: AutoMovieStagingUnit,
  ...paths: [string, ...string[]]
): void {
  for (const { statement, answers } of played.report.statements) {
    if (!paths.includes(statement.path.join("/"))) continue;
    for (const { outcome } of answers) {
      if ((outcome.type === "nearest" || outcome.type === "impossible") &&
          outcome.remains.unit === unit && outcome.remains.value > 0) return;
    }
  }
  assert.fail(`Expected a miss in ${unit} at ${paths.join(" or ")}. ${JSON.stringify(errors.map(({ reason }) => reason))}`);
}
