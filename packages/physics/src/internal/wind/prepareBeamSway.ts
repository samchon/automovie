import {
  AutoMovieGeometryMath,
  AutoMovieGeometryVector3 as Vector,
} from "@automovie/geometry";
import type { IAutoMovieVector3 } from "@automovie/interface";

import type { AutoMoviePhysicsWind } from "../../physics/dynamics/AutoMoviePhysicsWind";
import type { IBeamResponse } from "./IBeamResponse";
import type { IPreparedWindField } from "./IPreparedWindField";
import type { IWindFinding } from "./IWindFinding";
import type { IWindSpectrum } from "./IWindSpectrum";
import { assumeWind } from "./assumeWind";
import { measureBeam } from "./measureBeam";
import { respondBeamMode } from "./respondBeamMode";
import { tellWind } from "./tellWind";
import { windSpectrum } from "./windSpectrum";

/**
 * Bind the beam geometry and the wind response before sampling.
 *
 * The tapered cantilever and damped mode follow Habel, Kusternig and Wimmer
 * (2009), sections 4.1, 4.2 and 5.2.
 */
export function prepareBeamSway(
  cantilever: AutoMoviePhysicsWind.ICantilever,
  field: IPreparedWindField,
  told: IWindFinding[],
): AutoMoviePhysicsWind.ISway {
  const flows: boolean = field.density === undefined || field.density > 0;
  if (!flows)
    tellWind(
      told, "wind", "field.density", field.density!, "kg/m³", "a density above zero",
      "The density of air at sea level is taken.",
    );
  const beam: IBeamResponse = measureBeam(
    cantilever,
    told,
    flows ? field.density : undefined,
  );
  const { taper, loadToSlope, loadToTip } = beam;

  const directionLength: number = Vector.length(cantilever.direction);
  const points: boolean = directionLength > 0;
  if (!points)
    tellWind(
      told, "beam", "beam.direction", directionLength, "1",
      "a direction with a length above zero", "It stands upright.",
    );
  const direction: IAutoMovieVector3 = points
    ? Vector.normalize(cantilever.direction)
    : { x: 0, y: 1, z: 0 };
  const midpoint: IAutoMovieVector3 = Vector.addScaled(
    cantilever.base,
    direction,
    cantilever.length / 2,
  );
  const fallback: IAutoMovieVector3 = Vector.normalize(
    Vector.cross(
      direction,
      Math.abs(direction.x) < 0.9 ? { x: 1, y: 0, z: 0 } : { x: 0, y: 1, z: 0 },
    ),
  );
  const checkRatio = (ratio: number): number => {
    if (!Number.isFinite(ratio) || ratio < 0 || ratio > 1)
      throw new RangeError(
        `Beam length ratio must lie in [0, 1], received ${ratio}.`,
      );
    return ratio;
  };
  const bend = (
    across: IAutoMovieVector3,
    pressure: number,
    axis: IAutoMovieVector3,
  ): AutoMoviePhysicsWind.IBend => {
    if (pressure === 0 || loadToSlope === 0)
      return {
        tip: { x: 0, y: 0, z: 0 },
        angle: (ratio) => {
          checkRatio(ratio);
          return 0;
        },
        axis: { ...axis },
      };
    const slopeScale: number = pressure * loadToSlope;
    const slope = (ratio: number): number => {
      const remaining: number = 1 - ratio;
      const localRadius: number = remaining + taper * ratio;
      const u: number = remaining / localRadius;
      return slopeScale * (ratio / localRadius) * (1 + u + u * u);
    };
    const slopeAtTip: number = slopeScale / taper;
    const stretch: number = AutoMovieGeometryMath.hypot(1, slopeAtTip);
    const displacement: number = pressure * loadToTip / stretch;
    // Habel et al., section 4.2, using (stretch - 1) / slope =
    // slope / (stretch + 1) at small deflections.
    return {
      tip: Vector.addScaled(
        Vector.scale(across, displacement),
        direction,
        -displacement * (slopeAtTip / (stretch + 1)),
      ),
      angle: (ratio) => AutoMovieGeometryMath.atan2(slope(checkRatio(ratio)), 1) * 180 / Math.PI,
      axis: { ...axis },
    };
  };
  const bounded = (
    read: (t: number) => AutoMoviePhysicsWind.IBend,
    pressure: number,
  ): AutoMoviePhysicsWind.ISway =>
    // The tip's slope at this pressure, which no second exceeds.
    Object.assign(read, {
      peak: pressure === 0 || loadToSlope === 0
        ? 0
        : AutoMovieGeometryMath.atan2(pressure * loadToSlope / taper, 1) * 180 / Math.PI,
    });
  const transverse = (wind: IAutoMovieVector3): IAutoMovieVector3 =>
    Vector.addScaled(wind, direction, -Vector.dot(wind, direction));
  const spectrum: IWindSpectrum | undefined = field[windSpectrum]?.(midpoint);
  if (spectrum === undefined) {
    // A beam that takes no load or has no mode of its own follows every load at once.
    if (loadToSlope > 0 && beam.omega < Infinity) {
      const own: number = beam.omega / (2 * Math.PI);
      assumeWind(
        told,
        "wind",
        "field.at",
        own,
        "the wind as `prepare` gives it, whose gusts the beam answers by its mode",
        `The field tells its velocity and not how often it changes, so the beam bends as under a steady load at every second. This holds for changes that are slow beside its own ${own} swings a second.`,
      );
    }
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
    const { gain, lag } = respondBeamMode(beam, rate);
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
      pressure += mode.amplitude * AutoMovieGeometryMath.cos(mode.phase - mode.rate * t);
    return bend(lateral, pressure, axis);
  }, modes.reduce(
    (sum, { amplitude }): number => sum + Math.abs(amplitude),
    mean,
  ));
}
