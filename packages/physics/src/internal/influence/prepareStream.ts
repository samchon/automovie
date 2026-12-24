import {
  AutoMovieGeometryMath as Math3,
  AutoMovieGeometrySpectralFieldOperations as Spectral,
} from "@automovie/geometry";
import type { IAutoMovieStagingInfluenceFluid } from "@automovie/interface";

/**
 * Prepare how a stream changes with the place and the second beside its mean.
 *
 * Gusts are waves that the mean stream carries along, equal across it. Their sizes have the
 * spectrum of measured wind, and together they have the stated intensity.
 *
 * @returns The factor of the mean stream by the way along it and the height above the
 *   surface, both in metres, or `null` when it is 1 everywhere.
 * @reference TurbSim v2, equation 23: the spectrum of Kaimal.
 * @reference NREL/TP-5000-60429, equation 4-2: the growth with the height.
 * @reference Tessendorf, Simulating Ocean Water, 2004, section 3: the waves.
 */
export function prepareStream(
  { flow, shear, gusts }: Pick<IAutoMovieStagingInfluenceFluid, "flow" | "shear" | "gusts">,
): ((along: number, height: number, second: number) => number) | null {
  const speed: number = Math.sqrt(
    flow.x * flow.x + flow.y * flow.y + flow.z * flow.z,
  );
  const grows: boolean = speed > 0 && shear !== undefined && shear.exponent > 0;
  const swells: boolean = speed > 0 &&
    gusts !== undefined &&
    gusts.intensity > 0;
  if (!grows && !swells) return null;

  // The wave number counts in the length of the gusts, over twelve octaves.
  const waves = swells ? Spectral.drawSpectralWaves({
    density: (number) => Math3.pow(1 + (6 * number) / (2 * Math.PI), -5 / 3),
    dispersion: (number) => number,
    lowest: (2 * Math.PI) / 64,
    highest: 2 * Math.PI * 64,
    count: 16,
    direction: { x: 1, y: 0, z: 0 },
    spread: 0,
    seed: gusts!.seed,
  }) : [];
  const whole: number = Math.sqrt(
    waves.reduce((sum, { amplitude }) => sum + amplitude * amplitude, 0),
  );
  const size: number = whole > 0 ? (gusts!.intensity * Math.SQRT2) / whole : 0;
  return (along, height, second): number => {
    const growth: number = !grows
      ? 1
      : height <= 0
        ? 0
        : Math3.pow(height / shear!.reference, shear!.exponent);
    if (growth === 0 || waves.length === 0) return growth;
    const way: number = (along - speed * second) / gusts!.length;
    let swell: number = 1;
    for (const { amplitude, vector, phase } of waves)
      swell +=
      size * amplitude * Math3.cos(vector.x * way + phase);
    return growth * swell;
  };
}
