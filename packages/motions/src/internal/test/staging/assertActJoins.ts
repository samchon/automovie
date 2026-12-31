import assert from "node:assert/strict";

import type { IPlayedActs } from "./IPlayedActs";
import { assertJoined } from "./assertJoined";
import { assertNear } from "./assertNear";

/** Check distinct beats in order and each side's own velocity, even when a contact permits a jump. */
export function assertActJoins(
  played: Required<IPlayedActs>,
  body: string,
  parts: readonly (string | null)[],
  names: readonly string[],
): void {
  assertJoined(played, body, parts, names);
  const { motion, reader } = played;
  const events = motion.events.filter(({ kind, statement }) => kind === "instant" && names.includes(statement.path.join("/")));
  assert.deepEqual(events.map(({ statement }) => statement.path.join("/")), names);
  const index = motion.bodies.findIndex(({ id }) => id === body);
  const rig = motion.bodies[index]!.rig;
  const first = rig.links[0]!.id;
  for (const { second, statement } of events) {
    for (const side of ["left", "right"] as const) {
      // Over one microsecond the 10800 deg/s² joint limit changes the speed by at most 0.0108 deg/s.
      const dt = side === "left" ? -1e-6 : 1e-6;
      assert.ok(second + dt >= motion.interval.start && second + dt <= motion.interval.end);
      const at = reader.read({ second, side, rates: true });
      const near = reader.read({ second: second + dt, side });
      const a = at.bodies[index], b = near.bodies[index];
      assert.ok(a?.type === "present" && a.rates && a.velocities && b?.type === "present");
      const where = `${body} at ${statement.path.join("/")} from the ${side}`;
      const origin = played.pose(body, at)(first).position;
      const other = played.pose(body, near)(first).position;
      for (const [axis, key] of (["x", "y", "z"] as const).entries())
        assertNear(a.velocities[axis]!, (other[key] - origin[key]) / dt, `${where} ${key} speed`, 0.001);
      for (const [i, rate] of a.rates.entries()) {
        const { of, motion: kind } = rig.coordinates[i]!;
        assertNear(rate, (b.values[i]! - a.values[i]!) / dt, `${where} ${of} rate`, kind === "turn" ? 0.5 : 0.001);
      }
    }
  }
}
