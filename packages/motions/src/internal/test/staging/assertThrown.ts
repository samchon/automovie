import { AutoMovieGeometryMath, AutoMovieGeometryVector3 } from "@automovie/geometry";
import assert from "node:assert/strict";

import type { IPlayedActs } from "./IPlayedActs";
import { assertNear } from "./assertNear";
import { distanceOf } from "./distanceOf";

/** A reacher lets go at the centre of a box. No impulse changes its velocity or spin. */
export function assertThrown(
  played: Required<IPlayedActs>,
  arm: string,
  ball: string,
  second: number,
  tolerance: number,
): void {
  const { motion, reader } = played;
  const holder = motion.bodies.findIndex(({ id }) => id === arm);
  const load = motion.bodies.findIndex(({ id }) => id === ball);
  const link = motion.bodies[holder]!.rig.links.findIndex(({ id }) => id === "far");
  assert.ok(link >= 0);
  const left = reader.read({ second, side: "left", rates: true });
  const hand = left.bodies[holder], held = left.bodies[load];
  const free = reader.read({ second, side: "right", rates: true }).bodies[load];
  assert.ok(hand?.type === "present" && hand.velocities);
  assert.ok(held?.type === "present" && held.velocities);
  assert.ok(free?.type === "present" && free.velocities);

  // The end of the bar travels with its origin and turns about it.
  const pose = played.pose(arm, left);
  const tip = pose("tip").position;
  assertNear(distanceOf(tip, played.pose(ball, left)("middle").position), 0, "in the grip at release");
  const offset = AutoMovieGeometryVector3.subtract(tip, pose("far").position);
  const i = 6 * link;
  const rates = hand.velocities;
  const turn = AutoMovieGeometryVector3.cross({ x: rates[i + 3]!, y: rates[i + 4]!, z: rates[i + 5]! }, offset);
  for (const [axis, key] of (["x", "y", "z"] as const).entries()) {
    const speed = rates[i + axis]! + AutoMovieGeometryMath.radians(turn[key]);
    assertNear(free.velocities[axis]!, speed, `${ball} leaves at the tip's speed along ${key}`, tolerance);
    assertNear(free.velocities[axis]!, held.velocities[axis]!, `${ball} speed ${axis} at release`, tolerance);
    assertNear(free.velocities[axis + 3]!, held.velocities[axis + 3]!, `${ball} spin about ${key} at release`, 0.5);
  }
}
