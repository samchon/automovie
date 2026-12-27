import type { IAutoMovieWind } from "@automovie/interface";

import type { IWindFinding } from "./IWindFinding";
import { tellWind } from "./tellWind";

/**
 * Read a stated wind as one that can blow.
 *
 * A share whose numbers mean nothing is left out and told, and the rest blows as stated.
 */
export function readWind(
  { mean, density, shear, gusts }: IAutoMovieWind,
  told: IWindFinding[],
): IAutoMovieWind {
  const meanValid: boolean =
    Number.isFinite(mean.x) &&
    Number.isFinite(mean.y) &&
    Number.isFinite(mean.z);
  const read: IAutoMovieWind = {
    mean: meanValid ? { ...mean } : { x: 0, y: 0, z: 0 },
  };
  if (!meanValid) {
    const bad: number = !Number.isFinite(mean.x)
      ? mean.x
      : !Number.isFinite(mean.y)
        ? mean.y
        : mean.z;
    tellWind(
      told,
      "wind",
      "mean",
      bad,
      "m/s",
      "a finite mean velocity vector",
      "Still air (0, 0, 0) m/s is taken.",
    );
  }

  if (density !== undefined)
    if (density > 0 && Number.isFinite(density)) read.density = density;
    else
      tellWind(
        told, "wind", "density", density, "kg/m³", "a density above zero",
        "The density of air at sea level is taken.",
      );

  if (shear !== undefined) {
    const uniform: string = "The mean blows equally at every height.";
    const high: boolean = shear.height > 0 && Number.isFinite(shear.height);
    const grows: boolean = shear.exponent >= 0 &&
      Number.isFinite(shear.exponent);
    if (high && grows) read.shear = { ...shear };
    if (!high)
      tellWind(
        told, "wind", "shear.height", shear.height, "m",
        "a height above zero", uniform,
      );
    if (!grows)
      tellWind(
        told, "wind", "shear.exponent", shear.exponent, "1",
        "an exponent of zero or more", uniform,
      );
  }

  if (gusts !== undefined) {
    const steady: string = "The wind blows without gusts.";
    const sized: boolean = gusts.intensity >= 0 &&
      Number.isFinite(gusts.intensity);
    const long: boolean = gusts.length > 0 && Number.isFinite(gusts.length);
    if (sized && long) read.gusts = { ...gusts };
    if (!sized)
      tellWind(
        told, "wind", "gusts.intensity", gusts.intensity, "1",
        "a deviation of zero or more over the mean speed", steady,
      );
    if (!long)
      tellWind(
        told, "wind", "gusts.length", gusts.length, "m",
        "a length above zero", steady,
      );
  }
  return read;
}
