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
 * Uses logarithmic spectral synthesis (Shinozuka & Deodatis, 1991) over 16
 * dimensionless log-spaced bands spanning `f_L = L / λ ∈ [1/64, 64]` (6 octaves
 * on each side of the integral length scale `L`, i.e., `4/3` bands per octave).
 * Integrating the Kaimal spectrum `4 f_L / (1 + 6 f_L)^(5/3)` over `[1/64, 64]`
 * captures `> 96%` of the analytical variance while keeping band ratios
 * dimensionless so all wavenumbers rescale as `1 / L` under length-unit changes.
 *
 * @reference TurbSim v2, equation 23: the spectrum of Kaimal.
 * @reference Shinozuka and Deodatis, Simulation of Stochastic Processes by Spectral
 *   Representation, Applied Mechanics Reviews 44(4), 1991: logarithmic band synthesis.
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
