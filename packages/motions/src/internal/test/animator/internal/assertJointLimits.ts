import type {
  IAutoMovieStagedMotion,
  IAutoMovieStagedSample,
} from "@automovie/interface";
import assert from "node:assert/strict";

/**
 * Independently verify that every coordinate of a sampled body is finite and lies
 * within its declared rig limits `[least, most]` (within `tolerance`).
 */
export function assertJointLimits(
  motion: IAutoMovieStagedMotion,
  sample: IAutoMovieStagedSample,
  bodyId: string,
  tolerance: number = 1e-6,
): void {
  const bodyIndex: number = motion.bodies.findIndex((body) => body.id === bodyId);
  assert.ok(bodyIndex >= 0, `Missing body ${bodyId}`);
  const sampled = sample.bodies[bodyIndex];
  assert.ok(sampled?.type === "present", `Body ${bodyId} missing at ${sample.second} s`);
  const coordinates = motion.bodies[bodyIndex]!.rig.coordinates;
  assert.equal(sampled.values.length, coordinates.length);
  for (let i: number = 0; i < coordinates.length; ++i) {
    const coord = coordinates[i]!;
    const value: number = sampled.values[i]!;
    assert.ok(
      Math.abs(value) < Infinity,
      `Non-finite value ${value} on ${bodyId}.${coord.of}.${coord.axis ?? ""} at ${sample.second} s`,
    );
    assert.ok(
      value >= coord.least - tolerance && value <= coord.most + tolerance,
      `Joint limit violation on ${bodyId}.${coord.of}.${coord.axis ?? ""} at ${sample.second} s: ` +
        `${value} outside [${coord.least}, ${coord.most}]`,
    );
  }
}
