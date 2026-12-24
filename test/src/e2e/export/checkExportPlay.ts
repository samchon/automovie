import assert from "node:assert/strict";
import * as THREE from "three";

import type { IExportPlay } from "./IExportPlay";
import type { IReceivedPlay } from "./IReceivedPlay";

/**
 * Compare a moving model in the recipient with its source: every frame and every
 * vertex at every probe, and the last pose after the way back from the others.
 *
 * @returns The largest distances in metres, for the log.
 */
export function checkExportPlay(
  source: IExportPlay,
  received: IReceivedPlay,
): Record<string, number> {
  const { name, bound, probes, radii, nodes }: IExportPlay = source;
  assert.equal(received.nodes.length, probes.length);
  let frames: number = 0;
  const expected: THREE.Matrix4 = new THREE.Matrix4();
  const actual: THREE.Matrix4 = new THREE.Matrix4();
  for (const [i, seconds] of probes.entries()) {
    // The root itself has no node of its own in the report. Its error is in each frame.
    const placed: readonly (readonly number[])[] = nodes[i]!.slice(1);
    assert.equal(received.nodes[i]!.length, placed.length);
    for (const [k, world] of placed.entries()) {
      expected.fromArray(world);
      actual.fromArray(received.nodes[i]![k]!);
      // A turn moves the farthest vertex of the frame by the chord at its distance.
      const error: number = position(expected).distanceTo(position(actual)) +
        radii[k]! * chord(expected, actual);
      assert.ok(
        error <= bound,
        `${name}: frame ${k} is ${error} m off at ${seconds} s.`,
      );
      frames = Math.max(frames, error);
    }
  }
  const surface: number = farthest(source.vertices, received.vertices);
  assert.ok(surface <= bound, `${name}: the skin is ${surface} m off.`);
  const width: number = source.vertices.length / probes.length;
  assert.deepEqual(
    received.vertices.slice(0, width),
    received.vertices.slice(-width),
  );
  // The comparison above sees a single bone that is one millimetre off.
  const turned: number[] = received.turned.filter(
    (value: number | null): value is number => value !== null,
  );
  assert.ok(turned.length, `${name}: no bone carries a vertex.`);
  for (const value of turned)
    assert.ok(Math.abs(value - 0.001) <= 1e-6, `${name}: a turn of one millimetre moved the skin ${value} m.`);
  const dropped: number = received.dropped.reduce(
    (a: number, b: number): number => Math.max(a, b),
    0,
  );
  assert.ok(dropped > bound, `${name}: a missing channel went undetected.`);
  return { seeks: probes.length, frames, surface, dropped };
}

/** The largest distance between two lists of points in the same order. */
function farthest(
  source: readonly number[],
  imported: readonly number[],
): number {
  assert.equal(imported.length, source.length);
  let maximum: number = 0;
  for (let i: number = 0; i < source.length; i += 3)
    maximum = Math.max(maximum, Math.hypot(
      source[i]! - imported[i]!, source[i + 1]! - imported[i + 1]!, source[i + 2]! - imported[i + 2]!,
    ));
  return maximum;
}

function position(matrix: THREE.Matrix4): THREE.Vector3 {
  return new THREE.Vector3().setFromMatrixPosition(matrix);
}

/** The farthest that a point at one metre lies from itself under the two rotations. */
function chord(a: THREE.Matrix4, b: THREE.Matrix4): number {
  const angle: number = new THREE.Quaternion().setFromRotationMatrix(a)
    .angleTo(new THREE.Quaternion().setFromRotationMatrix(b));
  return 2 * Math.sin(angle / 2);
}
