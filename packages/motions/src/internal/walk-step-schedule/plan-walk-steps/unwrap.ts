import { AutoMovieEngineMath } from "@automovie/engine";

/**
 * The equivalent of an angle nearest a reference heading, so the headings
 * read along the path never jump by a full turn between footprints.
 */
export function unwrap(angle: number, near: number): number {
  return near + AutoMovieEngineMath.wrapDegrees(angle - near);
}
