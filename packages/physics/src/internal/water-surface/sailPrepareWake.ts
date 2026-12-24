import {
  AutoMovieGeometryEnvelope,
  AutoMovieGeometryMath,
} from "@automovie/geometry";
import type {
  IAutoMovieMotionMoved,
  IAutoMovieMotionWake,
  IAutoMovieResult,
} from "@automovie/interface";

import type { IKernelRefusal } from "../motion-validation/IKernelRefusal";
import { refuseKernel } from "../motion-validation/refuseKernel";
import { KELVIN_SLOPE } from "./KELVIN_SLOPE";

/** Evaluate the elevation law credited in KELVIN_SLOPE and its derivatives. */
export function sailPrepareWake(
  props: Omit<IAutoMovieMotionWake, "type">,
): IAutoMovieResult.ISuccess<IAutoMovieMotionMoved.ISurface, never> | IKernelRefusal<"wake"> {
  const { speed, length, height } = props;
  for (const axis of ["speed", "length", "height"] as const)
    if (props[axis] < 0)
      return refuseKernel("wake", axis, props[axis], "Give a finite nonnegative wake parameter.");
  if (speed <= 0.4 || length === 0 || height === 0)
    return { success: true, value: { at: () => () => ({
      height: 0, normal: { x: 0, y: 1, z: 0 }, velocity: { x: 0, y: 0, z: 0 },
    }) } };
  const smooth: (ratio: number) => number =
    AutoMovieGeometryEnvelope.prepareSmooth();
  const amplitude: number = (height / 1.45) * smooth((speed - 0.4) / 1.8);
  const halfLength: number = length / 2;
  const beam: number = length / 3.8;
  const halfBeam: number = beam / 2;
  const inverseBeam: number = 1 / beam;
  const inverseTail: number =
    1 / (1.35 * beam * (6 + Math.min(1.4, speed / 7) * 9));
  const beamQuarter: number = beam * 0.25;
  const armBase: number = beam * 0.14;
  const wedgeWidth: number = beam * 1.6 + 2;
  const centreInner: number = beam * 0.8;
  const centreOuter: number = beam * 2.2;
  const centreFloor: number = beam * 1.2;
  const bow: number = halfLength + beam * 0.2;
  const shoulder: number = beam * 0.7;
  const bowWidth: number = 1 / (beam * 0.85);
  const shoulderWidth: number = 1 / (beam * 1.5);
  const waveNumber: number = 9.81 / Math.max(4, speed ** 2);
  const divergentAlong: number = waveNumber / Math.cos(0.96);
  const divergentAcross: number = divergentAlong * Math.tan(0.96);
  // Subnormal hull lengths can overflow the reciprocal bow width or underflow inverseTail.
  if (inverseTail <= 0 || AutoMovieGeometryMath.overflowsBinary64(bowWidth))
    return refuseKernel("wake", "length", length, "Give a representable beam and wake length.");
  if (waveNumber <= 0)
    return refuseKernel("wake", "speed", speed, "Reduce speed to keep the wavenumber positive.");

  function slope(u: number): number {
    return u > 0 && u < 1 ? 6 * u * (1 - u) : 0;
  }

  // The pattern translates along +Z. At a fixed column the time derivative
  // is speed times the derivative in run = halfLength - z + speed * t.
  function point(x: number, z: number): IAutoMovieMotionMoved.ISurfacePoint {
    const lateral: number = Math.abs(x);
    const run: number = halfLength - z;
    const crestRadius: number = (Math.hypot(x, z - bow) * bowWidth) ** 2;
    const troughRadius: number = (Math.hypot(x, z - shoulder) *
      shoulderWidth) **
      2;
    const crest: number = 1.45 * Math.exp(-Math.min(20, crestRadius));
    const trough: number = 0.55 * Math.exp(-Math.min(20, troughRadius));
    const dc: number = crestRadius < 20 ? -2 * crest * bowWidth * bowWidth : 0;
    const dt: number = troughRadius < 20
      ? 2 * trough * shoulderWidth * shoulderWidth
      : 0;
    let elevation: number = crest - trough;
    let dx: number = (dc + dt) * lateral;
    let dr: number = dc * (bow - z) + dt * (shoulder - z);
    const back: number = (run * inverseBeam + 0.3) / 0.8;
    const behind: number = smooth(back);
    const tail: number = AutoMovieGeometryMath.clampUnitInterval(
      1 + z * inverseTail,
    );
    const line: number = run * KELVIN_SLOPE;
    const edge: number = (lateral - line - halfBeam) / wedgeWidth;
    const wedge: number = 1 - smooth(edge);
    if (behind > 0 && tail > 0 && wedge > 0) {
      const radius: number = Math.max(1, run * inverseBeam);
      const width: number = Math.max(line + centreOuter, centreFloor) -
        centreInner;
      const off: number = (lateral - centreInner) / width;
      const centre: number = 1 - smooth(off);
      const span: number = Math.max(run, halfBeam);
      const phase: number = waveNumber * (run - 1.35 * lateral ** 2 / span);
      const scale: number = 0.5 / Math.sqrt(radius);
      const transverseScale: number = scale * Math.cos(phase);
      const transverse: number = transverseScale * centre;
      const arm: number = Math.max(0.4, armBase + run * 0.022);
      const offset: number = (lateral - line - beamQuarter) / arm;
      const power: number = (offset * 0.5) ** 2;
      const envelope: number = 0.85 * Math.exp(-Math.min(24, power));
      const angle: number = divergentAlong * run + divergentAcross * lateral;
      const gain: number = 1.05 / Math.cbrt(radius);
      const divergentScale: number = gain * Math.cos(angle);
      const divergent: number = divergentScale * (0.15 + envelope);
      const sum: number = transverse + divergent;
      const weight: number = wedge * tail * behind;
      elevation += sum * weight;

      // Differentiate the two phases, their envelopes and the shared fade.
      const dEdge: number = -slope(edge) / wedgeWidth;
      const dCentre: number = -slope(off) / width * transverseScale;
      const dPhase: number = -scale * centre * Math.sin(phase) * waveNumber;
      const dOffset: number = power < 24
        ? -0.5 * offset * envelope * divergentScale / arm
        : 0;
      const dAngle: number = -gain * (0.15 + envelope) * Math.sin(angle);
      dx += weight * (dCentre - dPhase * 2.7 * lateral / span +
        dOffset + dAngle * divergentAcross) + sum * dEdge * tail * behind;
      dr += weight * (
        -dCentre * off * (line + centreOuter > centreFloor ? KELVIN_SLOPE : 0)
        + dPhase * (run > halfBeam ? 1 + 1.35 * (lateral / span) ** 2 : 1)
        - dOffset * (KELVIN_SLOPE + (arm > 0.4 ? 0.022 * offset : 0))
        + dAngle * divergentAlong
        - (radius > 1 ? (transverse / 2 + divergent / 3) / run : 0)
      ) + sum * (
        -dEdge * KELVIN_SLOPE * tail * behind
        - wedge * (tail < 1 ? inverseTail : 0) * behind
        + wedge * tail * slope(back) * inverseBeam / 0.8
      );
    }
    elevation *= amplitude;
    dx *= amplitude * Math.sign(x);
    dr *= amplitude;
    const norm: number = Math.hypot(dx, 1, dr);
    const rise: number = speed * dr;
    // Extreme query coordinates or speeds can overflow the computed slope norm or rise rate.
    if (
      norm > 0 &&
      !AutoMovieGeometryMath.overflowsBinary64(norm) &&
      (elevation >= 0 || elevation < 0) &&
      !AutoMovieGeometryMath.overflowsBinary64(elevation) &&
      (rise >= 0 || rise < 0) &&
      !AutoMovieGeometryMath.overflowsBinary64(rise)
    )
      return { height: elevation, normal: { x: -dx / norm, y: 1 / norm, z: dr / norm },
        velocity: { x: 0, y: rise, z: 0 } };
    throw new RangeError("The wake sample is unrepresentable.");
  }
  return {
    success: true,
    value: {
      at: (t) => {
        const travel: number = speed * t;
        return (x, z) => point(x, z - travel);
      },
    },
  };
}
