import {
  AutoMovieGeometryBinary64Operations,
  AutoMovieGeometryMath,
  AutoMovieGeometryVector3 as Vector,
} from "@automovie/geometry";
import type { IAutoMovieVector3, IAutoMovieWind } from "@automovie/interface";

import type { AutoMoviePhysicsWind } from "../../physics/dynamics/AutoMoviePhysicsWind";
import type { IBeamResponse } from "./IBeamResponse";
import type { IPreparedWindField } from "./IPreparedWindField";
import type { IWindFinding } from "./IWindFinding";
import type { IWindSpectrum } from "./IWindSpectrum";
import { measureBeam } from "./measureBeam";
import { prepareWindField } from "./prepareWindField";
import { readWind } from "./readWind";
import { respondBeamMode } from "./respondBeamMode";
import { windSpectrum } from "./windSpectrum";

const powBinary64 = AutoMovieGeometryBinary64Operations.powBinary64;

/**
 * Reduce the tip's turn that {@link prepareBeamSway} gives one beam at any
 * place to numbers a plate's place completes: the mean at the shear's height,
 * and each gust's wavenumber along the wind with its phase at the origin and the
 * mode's gain and lag added.
 *
 * Accepts either a raw {@link IAutoMovieWind} or an already-prepared wind field
 * so multiple beams in the same wind share one prepared gust spectrum.
 */
export function preparePlateSway(
  beam: AutoMoviePhysicsWind.IBeam,
  stated: IAutoMovieWind | IPreparedWindField,
  told: IWindFinding[],
): AutoMoviePhysicsWind.IPlates {
  const prepared: IPreparedWindField =
    "at" in stated ? stated : prepareWindField(readWind(stated, told));
  const wind: IAutoMovieWind =
    prepared.wind ?? ("mean" in stated ? stated : { mean: prepared.at(ORIGIN, 0) });
  const shaped: IBeamResponse = measureBeam(beam, told, prepared.density ?? wind.density);
  const shear: IAutoMovieWind.IShear | null =
    wind.shear === undefined || wind.shear.exponent === 0 ? null : wind.shear;
  const spectrum: IWindSpectrum =
    prepared[windSpectrum]?.(ORIGIN) ?? { mean: wind.mean, harmonics: [] };
  const { mean } = wind;
  const speed: number = Vector.length(mean);
  const slope: number = shaped.loadToSlope / shaped.taper;
  const harmonics: AutoMoviePhysicsWind.IGust[] = spectrum.harmonics.map(
    ({ amplitude, rate, phase }): AutoMoviePhysicsWind.IGust => {
      const { gain, lag } = respondBeamMode(shaped, rate);
      // Taylor advection: the phase moves along the wind at its mean speed.
      return { gain: 2 * amplitude * gain, wavenumber: rate / speed, rate, phase: phase + lag };
    },
  );
  const swing: number = harmonics.reduce(
    (sum: number, { gain }: AutoMoviePhysicsWind.IGust): number => sum + Math.abs(gain),
    1,
  );
  // The turn per squared growth of the mean, zero for what stands still at any height.
  const turn: number = slope * speed * speed * swing;
  return {
    mean,
    direction: speed === 0 ? { x: 0, y: 0, z: 0 } : Vector.scale(mean, 1 / speed),
    shear,
    slope,
    harmonics,
    peak: (top: number): number => {
      if (turn === 0) return 0;
      const scale: number =
        shear === null
          ? 1
          : powBinary64(Math.max(0, top) / shear.height, shear.exponent);
      return (AutoMovieGeometryMath.atan2(turn * scale * scale, 1) * 180) / Math.PI;
    },
  };
}

const ORIGIN: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
