import assert from "node:assert/strict";

import type { IPlayedActs } from "./IPlayedActs";
import { assertNear } from "./assertNear";
import { assertRootBearing } from "./assertRootBearing";

/** The instant `cut` calls off the way of an act, and its first bearing still holds to the planned end. */
export function assertOutlastingBearing(played: IPlayedActs, act: string, body: string, x: number, z: number = 0): void {
  assertRootBearing(played, act, body, x, z);
  const cut = played.second("cut");
  const end = played.second(act + "/end");
  assert.ok(end > cut, act + " is cut before its planned end");
  for (const { interval, statement } of played.motion.relations) {
    const path = statement.path.join("/");
    if (path === act + "/bearing0") assertNear(interval.end, end, path + " ends", 1e-6);
    else if (path.startsWith(act + "/way/")) assert.ok(interval.end <= cut, path + " outlasted cancellation");
  }
}
