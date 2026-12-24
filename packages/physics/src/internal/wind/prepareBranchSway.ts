import { AutoMovieGeometryVector3 as Vector } from "@automovie/geometry";
import type { IAutoMovieResult, IAutoMovieVector3 } from "@automovie/interface";

import type { AutoMoviePhysicsWind } from "../../physics/dynamics/AutoMoviePhysicsWind";
import type { IKernelRefusal } from "../motion-validation/IKernelRefusal";
import { refuseKernel } from "../motion-validation/refuseKernel";
import type { IBranchBeam } from "./IBranchBeam";
import type { IPreparedWindField } from "./IPreparedWindField";
import type { IWindSpectrum } from "./IWindSpectrum";
import { measureBranchBeam } from "./measureBranchBeam";
import { respondBranchMode } from "./respondBranchMode";
import { windSpectrum } from "./windSpectrum";

/**
 * Bind the beam geometry and the wind response before sampling.
 *
 * The tapered cantilever and damped mode follow Habel, Kusternig and Wimmer
 * (2009), sections 4.1, 4.2 and 5.2.
 */
export function prepareBranchSway(
  branch: AutoMoviePhysicsWind.IBranch,
  field: IPreparedWindField,
):
  | IAutoMovieResult.ISuccess<AutoMoviePhysicsWind.ISway, never>
  | IKernelRefusal<"branch"> {
  const measured: ReturnType<typeof measureBranchBeam> = measureBranchBeam(
    branch,
    field.density,
  );
  if (!measured.success) return measured;
  const directionLength: number = Vector.length(branch.direction);
  if (directionLength <= 0)
    return refuseKernel(
      "branch", "branch.direction", directionLength, "Use a positive value.",
      { unit: "1", minimum: 0 },
    );
  const beam: IBranchBeam = measured.value;
  const { taper, loadToSlope, loadToTip } = beam;

  const direction: IAutoMovieVector3 = Vector.normalize(branch.direction);
  const midpoint: IAutoMovieVector3 = Vector.addScaled(
    branch.base,
    direction,
    branch.length / 2,
  );
  const fallback: IAutoMovieVector3 = Vector.normalize(
    Vector.cross(
      direction,
      Math.abs(direction.x) < 0.9 ? { x: 1, y: 0, z: 0 } : { x: 0, y: 1, z: 0 },
    ),
  );
  const bend = (
    across: IAutoMovieVector3,
    pressure: number,
    axis: IAutoMovieVector3,
  ): AutoMoviePhysicsWind.IBend => {
    if (pressure === 0)
      return { tip: { x: 0, y: 0, z: 0 }, angle: () => 0, axis: { ...axis } };
    const slopeScale: number = pressure * loadToSlope;
    const slope = (ratio: number): number => {
      const remaining: number = 1 - ratio;
      const localRadius: number = remaining + taper * ratio;
      const u: number = remaining / localRadius;
      return slopeScale * (ratio / localRadius) * (1 + u + u * u);
    };
    const slopeAtTip: number = slopeScale / taper;
    const stretch: number = Math.hypot(1, slopeAtTip);
    const displacement: number = pressure * loadToTip / stretch;
    // Habel et al., section 4.2, using (stretch - 1) / slope =
    // slope / (stretch + 1) at small deflections.
    return {
      tip: Vector.addScaled(
        Vector.scale(across, displacement),
        direction,
        -displacement * (slopeAtTip / (stretch + 1)),
      ),
      angle: (ratio) => Math.atan(slope(Math.min(1, Math.max(0, ratio)))) * 180 / Math.PI,
      axis: { ...axis },
    };
  };
  const bounded = (
    read: (t: number) => AutoMoviePhysicsWind.IBend,
    pressure: number,
  ): IAutoMovieResult.ISuccess<AutoMoviePhysicsWind.ISway, never> => ({
    success: true,
    // The tip's slope at this pressure, which no second exceeds.
    value: Object.assign(read, {
      peak: pressure === 0
        ? 0
        : Math.atan(pressure * loadToSlope / taper) * 180 / Math.PI,
    }),
  });
  const transverse = (wind: IAutoMovieVector3): IAutoMovieVector3 =>
    Vector.addScaled(wind, direction, -Vector.dot(wind, direction));
  const spectrum: IWindSpectrum | undefined = field[windSpectrum]?.(midpoint);
  if (spectrum === undefined) {
    return bounded((t) => {
      const across: IAutoMovieVector3 = transverse(field.at(midpoint, t));
      const speed: number = Vector.length(across);
      const lateral: IAutoMovieVector3 = Vector.normalize(across);
      return bend(
        lateral,
        speed * speed,
        speed === 0
          ? fallback
          : Vector.normalize(Vector.cross(direction, lateral)),
      );
    }, field.peak * field.peak);
  }
  const across: IAutoMovieVector3 = transverse(spectrum.mean);
  const speed: number = Vector.length(across);
  const mean: number = speed * speed;
  const lateral: IAutoMovieVector3 = Vector.normalize(across);
  const axis: IAutoMovieVector3 =
    speed === 0 ? fallback : Vector.normalize(Vector.cross(direction, lateral));
  if (speed === 0 || spectrum.harmonics.length === 0) {
    const steady: AutoMoviePhysicsWind.IBend = bend(lateral, mean, axis);
    return bounded(
      () => ({
        ...steady,
        tip: { ...steady.tip },
        axis: { ...steady.axis },
      }),
      mean,
    );
  }
  const modes: IWindSpectrum["harmonics"][number][] = spectrum.harmonics.map((
    { amplitude, rate, phase },
  ) => {
    const { gain, lag } = respondBranchMode(beam, rate);
    return {
      // Linearize squared flow speed about its transverse mean.
      amplitude: 2 * mean * amplitude * gain,
      rate,
      phase: phase + lag,
    };
  });
  return bounded((t) => {
    let pressure: number = mean;
    for (const mode of modes)
      pressure += mode.amplitude * Math.cos(mode.phase - mode.rate * t);
    return bend(lateral, pressure, axis);
  }, modes.reduce(
    (sum, { amplitude }): number => sum + Math.abs(amplitude),
    mean,
  ));
}
