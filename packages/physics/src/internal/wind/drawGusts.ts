import {
  AutoMovieGeometryMath as Math3,
  AutoMovieGeometrySpectralFieldOperations as Spectral,
} from "@automovie/geometry";
import type { IAutoMovieWind } from "@automovie/interface";

import type { IGustWave } from "./IGustWave";

/**
 * Draw the waves of gusts, whose sizes have the spectrum of measured wind and together the
 * stated intensity.
 *
 * The wave number counts in the length of the gusts, over the six octaves on each side of it.
 *
 * @reference TurbSim v2, equation 23: the spectrum of Kaimal.
 * @reference Tessendorf, Simulating Ocean Water, 2004, section 3: the waves.
 */
export function drawGusts(
  { intensity, seed }: Pick<IAutoMovieWind.IGusts, "intensity" | "seed">,
): readonly IGustWave[] {
  const waves = Spectral.drawSpectralWaves({
    density: (number) => Math3.pow(1 + (6 * number) / (2 * Math.PI), -5 / 3),
    dispersion: (number) => number,
    lowest: (2 * Math.PI) / 64,
    highest: 2 * Math.PI * 64,
    count: 16,
    direction: { x: 1, y: 0, z: 0 },
    spread: 0,
    seed,
  });
  const whole: number = Math.sqrt(
    waves.reduce((sum, { amplitude }) => sum + amplitude * amplitude, 0),
  );
  const size: number = whole > 0 ? (intensity * Math.SQRT2) / whole : 0;
  return waves.map(({ amplitude, vector, phase }) => ({
    amplitude: size * amplitude,
    number: vector.x,
    phase,
  }));
}
