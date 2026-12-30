import assert from "node:assert/strict";

import type { IPlayedActs } from "./IPlayedActs";
import { assertNear } from "./assertNear";
import { velocityAt } from "./velocityAt";

/** A foot or other part comes down to a fixed support, stays still there and lifts away. */
export function assertSupportRate(
  played: IPlayedActs,
  body: string,
  part: string,
  moment: string,
  change: "lands" | "leaves",
): void {
  const second = played.second(moment);
  const where = body + " " + part + " at " + moment;
  const free = velocityAt(played, body, part, second, change === "lands" ? "left" : "right");
  // At a soft change of support, compare with zero to 1 mm/s as in assertActJoins.
  assert.ok((change === "lands" ? -free.y : free.y) >= -0.001, where + " free vertical speed " + free.y);
  if (change === "lands" && second === played.motion.interval.end) return;
  const down = velocityAt(played, body, part, second, change === "lands" ? "right" : "left");
  assertNear(Math.hypot(down.x, down.y, down.z), 0, where + " during support", 0.001);
}
