import { AutoMovieGeometryQuaternion } from "@automovie/geometry";
import assert from "node:assert/strict";

import type { IPlayedActs } from "./IPlayedActs";
import { assertNear } from "./assertNear";
import { distanceOf } from "./distanceOf";

/** Check a moving cut against the approach to it and the departure from it. */
export function assertMovingCut(
  played: Required<IPlayedActs>,
  body: string,
  part: string,
  second: number,
): void {
  const { motion, reader } = played;
  const index = motion.bodies.findIndex(({ id }) => id === body);
  assert.ok(index >= 0);
  assertNear(played.second("cut"), second, "cut clock", 1e-6);
  assert.ok(motion.events.every(({ second }, i) => i === 0 || second >= motion.events[i - 1]!.second), "chronological events");
  const cuts = motion.events.filter(({ kind, statement }) => kind === "instant" && statement.path.join("/") === "cut");
  assert.equal(cuts.length, 1);
  assertNear(cuts[0]!.second, second, "cut event", 1e-6);
  const before = played.frame(body, part, second, "left");
  const after = played.frame(body, part, second, "right");
  assertNear(distanceOf(before.position, after.position), 0, `${part} position at cut`);
  assertNear(AutoMovieGeometryQuaternion.angle(before.rotation, after.rotation), 0, `${part} rotation at cut`, Math.PI / 360);
  for (const side of ["left", "right"] as const) {
    const dt = side === "left" ? -0.00001 : 0.00001;
    const sample = reader.read({ second, side, rates: true });
    const here = sample.bodies[index];
    const next = reader.read({ second: second + dt, side }).bodies[index];
    assert.ok(here?.type === "present" && here.rates && next?.type === "present");
    if (side === "left") assert.ok(here.rates.some((rate) => Math.abs(rate) > 0.01), `${body} moves into the cut`);
    for (const [i, rate] of here.rates.entries()) {
      const { of, motion: kind } = motion.bodies[index]!.rig.coordinates[i]!;
      const expected = (next.values[i]! - here.values[i]!) / dt;
      assertNear(rate, expected, `${of} rate from the ${side}`, kind === "slide" ? 0.001 : 0.5);
    }
    const active = motion.relations.flatMap(({ interval: { start, end } }, number) =>
      (side === "left" ? start < second && second <= end : start <= second && second < end) ? [number] : []);
    assert.deepEqual([...sample.relations], active, `contacts on the ${side}`);
  }
}
