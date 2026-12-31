import {
  AutoMovieGeometryMath,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type { IAutoMovieVector3, IAutoMovieWind } from "@automovie/interface";

import type { AutoMoviePhysicsWind } from "../../physics/dynamics/AutoMoviePhysicsWind";
import type { IBeamResponse } from "./IBeamResponse";
import type { IPreparedWindField } from "./IPreparedWindField";
import type { IWindFinding } from "./IWindFinding";
import type { IWindShare } from "./IWindShare";
import type { IWindSpectrum } from "./IWindSpectrum";
import { assumeWind } from "./assumeWind";
import { measureBeam } from "./measureBeam";
import { prepareWindShare } from "./prepareWindShare";
import { readFieldDensity } from "./readFieldDensity";
import { readWind } from "./readWind";
import { respondBeamMode } from "./respondBeamMode";
import { tellSteepBend } from "./tellSteepBend";
import { windSpectrum } from "./windSpectrum";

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
  const prepared: IPreparedWindField | null = "at" in stated ? stated : null;
  const wind: IAutoMovieWind = "at" in stated
    ? stated.wind ?? { mean: stated.at(ORIGIN, 0) }
    : readWind(stated, told);
  const density: number | undefined = prepared === null
    ? wind.density
    : readFieldDensity(prepared, told);
  const shaped: IBeamResponse = measureBeam(beam, told, density);
  const shear: IAutoMovieWind.IShear | null =
    wind.shear === undefined || wind.shear.exponent === 0 ? null : wind.shear;
  const spectrum: IWindSpectrum | undefined = prepared?.[windSpectrum]?.(ORIGIN);
  if (prepared !== null && spectrum === undefined)
    assumeWind(
      told, "wind", "field.at", 0,
      "a prepared wind with a spatial gust spectrum",
      "The plates use the wind at the origin at second zero as a uniform steady wind.",
    );
  const { mean } = wind;
  const speed: number = AutoMovieGeometryVector3.length(mean);
  const slope: number = shaped.loadToSlope / shaped.taper;
  const harmonics: AutoMoviePhysicsWind.IGust[] = [];
  let swing: number = 1;
  const add = (amplitude: number, rate: number, phase: number): void => {
    const { gain, lag } = respondBeamMode(shaped, rate);
    const response: number = 2 * amplitude * gain;
    harmonics.push({ gain: response, wavenumber: rate / speed, rate, phase: phase + lag });
    swing += Math.abs(response);
  };
  // A prepared field has drawn its gusts already.
  const { grow, harmonics: drawn }: IWindShare = prepareWindShare(
    speed, shear ?? undefined, prepared === null ? wind.gusts : undefined,
  );
  const table: ArrayLike<number> = spectrum?.harmonics ?? drawn;
  for (let i: number = 0; i < table.length; i += 4)
    add(table[i]!, table[i + 2]!, table[i + 3]!);
  // The turn per squared growth of the mean, zero for what stands still at any height.
  const turn: number = slope * speed * speed * swing;
  // Under shear the slope depends on the height of a plate, which `peak` is asked for.
  if (shear === null) tellSteepBend(told, turn);
  const uniform: number = shear === null && turn !== 0
    ? (AutoMovieGeometryMath.atan2(turn, 1) * 180) / Math.PI
    : 0;
  return {
    mean: { ...mean },
    direction: speed === 0 ? { x: 0, y: 0, z: 0 } : AutoMovieGeometryVector3.scale(mean, 1 / speed),
    shear: shear === null ? null : { ...shear },
    slope,
    harmonics,
    peak: (top: number): number => {
      if (turn === 0 || shear === null) return uniform;
      const scale: number = grow(top);
      return (AutoMovieGeometryMath.atan2(turn * scale * scale, 1) * 180) / Math.PI;
    },
  };
}

const ORIGIN: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
