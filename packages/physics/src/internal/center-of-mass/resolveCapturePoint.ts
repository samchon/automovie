import {
  AutoMovieGeometryGravity as Gravity,
  AutoMovieGeometryMath as Math3,
} from "@automovie/geometry";

import type { ICapturePointProps } from "./ICapturePointProps";
import type { ICapturePointResult } from "./ICapturePointResult";

/**
 * Resolve the Instantaneous Capture Point (extrapolated centre of mass) in
 * world XZ on the support plane under one sourced pendulum-length law.
 *
 * Follows IHMC Open Robotics Software (`ihmcrobotics/ihmc-open-robotics-software@4d2cfcc`,
 * Apache-2.0, `capturePoint/CapturePointTools.java:39-50,248-255`; Hof et al.
 * 2005 *J. Biomechanics* 38(1):1-8; Pratt et al. 2006 *Humanoids*):
 * `omega_0 = sqrt(g / L)` with `L = pendulumLength ?? (center.y - floor)`,
 * `xi = (center.x + velocity.x / omega_0, floor, center.z + velocity.z / omega_0)`.
 */
export function resolveCapturePoint(
  props: ICapturePointProps,
): ICapturePointResult {
  const gravity: number = props.gravity ?? Gravity.STANDARD;
  const pendulumLength: number =
    props.pendulumLength ?? props.center.y - props.floor;
  if (gravity <= 0) {
    return {
      success: false,
      termination: "invalidInput",
      reason: `Gravity must be positive, received ${gravity}.`,
    };
  }
  if (pendulumLength <= 0) {
    return {
      success: false,
      termination: "invalidInput",
      reason: `Pendulum length must be positive, received ${pendulumLength}.`,
    };
  }
  const ratio: number = gravity / pendulumLength;
  const frequency: number = Math.sqrt(ratio);
  // Detect the frequency or extrapolation's own arithmetic overflow.
  if (
    Math3.overflowsBinary64(ratio) ||
    Math3.overflowsBinary64(frequency) ||
    frequency <= 0
  ) {
    return {
      success: false,
      termination: "nonfinite",
      reason: "Pendulum frequency overflowed binary64.",
    };
  }
  const x: number = props.center.x + props.velocity.x / frequency;
  const z: number = props.center.z + props.velocity.z / frequency;
  // Detect the capture-point extrapolation's own arithmetic overflow.
  if (Math3.overflowsBinary64(x) || Math3.overflowsBinary64(z)) {
    return {
      success: false,
      termination: "nonfinite",
      reason: "Capture point coordinates overflowed binary64.",
    };
  }
  return {
    success: true,
    value: {
      capturePoint: { x, y: props.floor, z },
      frequency,
      pendulumLength,
    },
  };
}
