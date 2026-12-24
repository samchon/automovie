import assert from "node:assert/strict";

import type { IPlayedActs } from "./IPlayedActs";

/** Seconds that are read. */
const COUNT: number = 200;

/** Whether every coordinate of a body stays in its range, read at 200 seconds from one to another. */
export function assertInRange(played: IPlayedActs, body: string, from: number, to: number): void {
  const coordinates = played.motion.bodies.find((one) => one.id === body)?.rig.coordinates;
  assert.ok(coordinates !== undefined, `no body ${body}`);
  for (let step = 0; step < COUNT; step++) {
    const second: number = from + ((to - from) * step) / (COUNT - 1);
    for (const { of, axis, least, most } of coordinates) {
      const value: number = played.value(body, of, second, axis);
      assert.ok(value >= least - 0.001 && value <= most + 0.001, `${of} ${axis} is ${value} at ${second}, outside ${least} to ${most}`);
    }
  }
}
