import { AutoMovieGeometryMath } from "@automovie/geometry";
import assert from "node:assert/strict";
import { describe, test } from "vitest";
import * as THREE from "three";

import type { AutoMovieRenderHumanCartoon } from "../../scene/skeletal/AutoMovieRenderHumanCartoon";
import { projectCartoonGaze } from "./projectCartoonGaze";

/** A direction `yaw` degrees to the left of +Z and `pitch` degrees above it. */
function direction(yaw: number, pitch: number): THREE.Vector3 {
  const turn: number = THREE.MathUtils.degToRad(yaw);
  const lift: number = THREE.MathUtils.degToRad(pitch);
  return new THREE.Vector3(
    AutoMovieGeometryMath.cos(lift) * AutoMovieGeometryMath.sin(turn),
    AutoMovieGeometryMath.sin(lift),
    AutoMovieGeometryMath.cos(lift) * AutoMovieGeometryMath.cos(turn),
  );
}

describe("projectCartoonGaze", (): void => {
  test("reads yaw toward the left and pitch upward in half degrees, whatever the length", (): void => {
    const cases: readonly (readonly [number, number, number, number])[] = [
      [12, 8, 12, 8],
      [-12.2, -7.8, -12, -8],
      [0, 0, 0, 0],
    ];
    for (const [yaw, pitch, horizontal, vertical] of cases) {
      const gaze: AutoMovieRenderHumanCartoon.IEyeGaze = projectCartoonGaze(
        direction(yaw, pitch).multiplyScalar(3),
      )!;
      assert.ok(gaze.horizontal === horizontal && gaze.vertical === vertical);
    }
  });

  test("stops at 30 degrees sideways and 20 degrees up or down", (): void => {
    assert.deepEqual(projectCartoonGaze(direction(75, 50)), { horizontal: 30, vertical: 20 });
    assert.deepEqual(projectCartoonGaze(direction(-75, -50)), { horizontal: -30, vertical: -20 });
  });

  test("has no gaze behind the head and a centred one without a direction", (): void => {
    assert.equal(projectCartoonGaze(new THREE.Vector3(0.5, 0, -1)), undefined);
    assert.deepEqual(projectCartoonGaze(new THREE.Vector3()), { horizontal: 0, vertical: 0 });
  });
});
