import { FILM_SAMPLE_UNIFORM } from "./FILM_SAMPLE_UNIFORM";

/** Draw one sub-frame sample of `count`, with both numbers known to the shaders. */
export function withFilmSample(
  index: number,
  count: number,
  draw: () => void,
): void {
  const { value }: { readonly value: Float32Array } = FILM_SAMPLE_UNIFORM;
  const prior: Float32Array = value.slice();
  value.set([index, count]);
  try {
    draw();
  } finally {
    value.set(prior);
  }
}
