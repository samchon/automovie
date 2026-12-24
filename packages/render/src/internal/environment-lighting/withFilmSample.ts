import { FILM_SAMPLE_UNIFORM } from "./FILM_SAMPLE_UNIFORM";

/** Draw one sub-frame sample, with its number known to the shaders. */
export function withFilmSample(index: number, draw: () => void): void {
  const { value }: { readonly value: Float32Array } = FILM_SAMPLE_UNIFORM;
  const prior: number = value[0]!;
  value[0] = index;
  try {
    draw();
  } finally {
    value[0] = prior;
  }
}
