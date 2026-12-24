/**
 * What an inspection changed in a scene, as bits combined by `|`.
 *
 * Every change an inspection makes declares its bits, and whoever reads the
 * scene states the bits that make its reading wrong. A reader is disturbed when
 * the two have a bit in common, so neither needs a list of the other.
 */
export namespace AutoMovieRenderInspectionEffect {
  /** An object or a bone moved. */
  export const TRANSFORM: number = 1;

  /** Vertices, indices or a clipping plane changed which surface exists. */
  export const GEOMETRY: number = 2;

  /** An object was hidden or shown. */
  export const VISIBILITY: number = 4;

  /** A material, a colour, a shader, the backdrop or the image lighting changed. */
  export const MATERIAL: number = 8;

  /** Objects were added to the scene. */
  export const ADDED: number = 16;

  /** Only the finished picture changed. */
  export const SCREEN: number = 32;

  /** What disturbs a check of the placed surfaces, such as a contact or a gap. */
  export const SURFACES: number = TRANSFORM | GEOMETRY | VISIBILITY | ADDED;

  /** What disturbs a picture of the placed scene, such as a mirror, or a pick. */
  export const APPEARANCE: number = SURFACES | MATERIAL;
}
