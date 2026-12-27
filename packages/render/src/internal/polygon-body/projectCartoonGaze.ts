import { AutoMovieGeometryMath } from "@automovie/geometry";
import * as THREE from "three";

import type { AutoMovieRenderHumanCartoon } from "../../scene/skeletal/AutoMovieRenderHumanCartoon";

/**
 * Read a direction in head axes as the gaze a cartoon pupil draws.
 *
 * Head axes are +X to the left, +Y up and +Z ahead. The pupil turns at most 30°
 * sideways and 20° up or down, in steps of 0.5°. The projection follows VRM
 * 1.0's world-to-head yaw and pitch.
 * {@link https://github.com/vrm-c/vrm-specification/blob/master/specification/VRMC_vrm-1.0/lookAt.md#yaw-and-pitch-in-lookat-space}
 *
 * @param direction Direction of any length. Zero length gives zero degrees.
 * @returns The gaze, or undefined for a direction behind the head.
 */
export function projectCartoonGaze(
  direction: THREE.Vector3,
): AutoMovieRenderHumanCartoon.IEyeGaze | undefined {
  const { x, y, z } = direction;
  if (z < 0) return undefined;
  function step(radians: number, limit: number): number {
    return (
      Math.round(
        THREE.MathUtils.clamp(
          THREE.MathUtils.radToDeg(radians),
          -limit,
          limit,
        ) * 2,
      ) / 2
    );
  }
  return {
    horizontal: step(AutoMovieGeometryMath.atan2(x, z), 30),
    vertical: step(
      AutoMovieGeometryMath.atan2(y, AutoMovieGeometryMath.hypot(x, z)),
      20,
    ),
  };
}
