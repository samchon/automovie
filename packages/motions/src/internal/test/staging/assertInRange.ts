import assert from "node:assert/strict";

import type { IPlayedActs } from "./IPlayedActs";

/** Seconds that are read. */
const COUNT: number = 200;

/** Metres, or radians given in degrees, by which a joint may stand past its range. */
const PAST: number = 0.001;
const PAST_TURN: number = (PAST * 180) / Math.PI;

/** Whether every coordinate of a body stays in its range, read at 200 seconds from one to another. */
export function assertInRange(played: IPlayedActs, body: string, from: number, to: number): void {
  const index: number = played.motion.bodies.findIndex((one) => one.id === body);
  const coordinates = played.motion.bodies[index]?.rig.coordinates;
  assert.ok(coordinates !== undefined, `no body ${body}`);
  for (let step = 0; step < COUNT; step++) {
    const second: number = from + ((to - from) * step) / (COUNT - 1);
    const sample = played.reader?.read({ second }).bodies[index];
    if (played.reader) assert.ok(sample?.type === "present", `${body} is absent at ${second}`);
    for (const [i, { of, axis, least, most, unit }] of coordinates.entries()) {
      const value: number = sample?.type === "present" ? sample.values[i]! : played.value(body, of, second, axis);
      const past: number = unit === "deg" ? PAST_TURN : PAST;
      assert.ok(value >= least - past && value <= most + past, `${of} ${axis} is ${value} at ${second}, outside ${least} to ${most}`);
    }
  }
}
