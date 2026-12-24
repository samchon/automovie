import type { IAutoMovieProceduralPattern } from "@automovie/interface";

/**
 * Write the arguments of `autoMovieProceduralFractal` between its seed and its
 * point, with `number` writing the lacunarity and the gain.
 */
export function proceduralFractalGlsl(
  fractal: IAutoMovieProceduralPattern.IFractal,
  number: (value: number) => string,
): string {
  return `${fractal.layer}u, ${fractal.octaves}, ${number(fractal.lacunarity)}, ${number(fractal.gain)}`;
}
