import assert from "node:assert/strict";

import type { IPlayedActs } from "./IPlayedActs";
import { assertNear } from "./assertNear";

/** Compare the largest reported miss of a joint in degrees with the returned joint at that time. */
export function assertCoordinateGap(
  played: Pick<IPlayedActs, "report" | "value">,
  path: string,
  { body, of }: { readonly body: string; readonly of: string },
  wanted: (second: number) => number,
): void {
  const misses = played.report.statements
    .filter(({ statement }) => statement.path.join("/") === path)
    .flatMap(({ answers }) => answers)
    .flatMap(({ outcome, worst }) =>
      (outcome.type === "nearest" || outcome.type === "impossible") && outcome.remains.unit === "deg" && worst !== null
        ? [{ gap: outcome.remains.value, worst }] : []);
  assert.ok(misses.length > 0, `No miss in degrees at ${path}.`);
  const { gap, worst } = misses.reduce((most, one) => (one.gap > most.gap ? one : most));
  assertNear(gap, Math.abs(wanted(worst) - played.value(body, of, worst, undefined, "left")), `${path} at ${worst}`, 0.01);
}
