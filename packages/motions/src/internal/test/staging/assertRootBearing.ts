import assert from "node:assert/strict";

import type { IPlayedActs } from "./IPlayedActs";
import { assertNear } from "./assertNear";
import { distanceOf } from "./distanceOf";

/** A fixed post has the same pose even if its bearing was dropped. Check the relation as well. */
export function assertRootBearing(played: IPlayedActs, act: string, body: string, x: number, z: number = 0): void {
  const path = act + "/bearing0";
  const bearing = played.motion.relations.find(({ statement }) => statement.path.join("/") === path);
  assert.ok(bearing, path);
  assert.ok(bearing.b.type === "fixed" && played.motion.bodies[bearing.b.body]?.id === body, path);
  assert.equal(bearing.b.link, 0, path);
  const { start, end } = bearing.interval;
  assertNear(start, played.second(act + "/begin"), path + " begin", 1e-6);
  assert.ok(end > start, path + " has a holding interval");
  for (const second of [start, (start + end) / 2, end]) {
    const frame = played.frame(body, null, second, second === end ? "left" : "right");
    assertNear(distanceOf(frame.position, { x, y: 0, z }), 0, path + " root at " + second);
  }
}
