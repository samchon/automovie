import assert from "node:assert/strict";

import type { IPlayedActs } from "./IPlayedActs";

/** Seconds that are read. */
const COUNT: number = 200;

/** Metres, or radians given in degrees, by which a joint may stand past its range. */
const PAST: number = 0.001;
const PAST_TURN: number = (PAST * 180) / Math.PI;

/** Whether every coordinate of a body stays in its range, read at 200 seconds from one to another. */
export function assertInRange(played: IPlayedActs, body: string, from: number, to: number): void {
  const coordinates = played.motion.bodies.find((one) => one.id === body)?.rig.coordinates;
  assert.ok(coordinates !== undefined, `no body ${body}`);
  for (let step = 0; step < COUNT; step++) {
    const second: number = from + ((to - from) * step) / (COUNT - 1);
    for (const { of, axis, least, most, unit } of coordinates) {
      const value: number = played.value(body, of, second, axis);
      const past: number = unit === "deg" ? PAST_TURN : PAST;
      assert.ok(value >= least - past && value <= most + past, `${of} ${axis} is ${value} at ${second}, outside ${least} to ${most}`);
    }
  }
}
