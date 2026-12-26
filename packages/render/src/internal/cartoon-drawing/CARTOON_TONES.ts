/**
 * Dimensionless cel-shading, Kuwahara abstraction and rim-highlight defaults
 * for cartoon rendering. Angles are cosines and lengths are multiples of the
 * drawn line width, independent of subject scale.
 *
 * `edge`, `bright` and `detail` are the published defaults of
 * `IAutoMovieRenderStyleCartoon`, and `width` is the line-width fallback when a
 * style omits `line`. The remaining non-style-overridden ratios (`marks`,
 * `steps`, `texels`, `bounce`, `rim`, `side`, `gloss`, `spot`, `shine`, `soft`,
 * `flat`, `ink`, `band`, `locks`, `strand`) are empirical NPR defaults rather
 * than paper-prescribed constants.
 *
 * @reference [three-vrm](https://github.com/pixiv/three-vrm): stepped toon
 *   shading ramp and rim lighting.
 * @reference Kyprianidis, Kang and Döllner 2009, "Image and Video Abstraction
 *   by Anisotropic Kuwahara Filtering", Computer Graphics Forum 28(7): paint
 *   smoothing radius and detail preservation.
 */
export const CARTOON_TONES = {
  /**
   * Cosine to the key at which light turns into shade, 0 to under 1. Above zero,
   * because a surface that the key only grazes is mostly in its own shadow.
   */
  edge: 0.12,

  /** Cosine to the key from which the third step begins, `edge` to 1. */
  bright: 0.62,

  /** Radius under which paint, shadows and locks lose their shape: line widths, from 0. */
  detail: 2,

  /**
   * Difference to the paint around it, shares of the brighter, from which a small
   * mark in a picture is left out less and from which it is kept whole, 0 to 1. A
   * vein or a pore is faint and goes. An iris, a button or a letter stays.
   */
  marks: [0.35, 0.6],

  /** Width of the line that a style without one simplifies by: share of the picture's height. */
  width: 0.002,

  /** What the second and the third of three steps multiply the lit colour by, above 0. */
  steps: [0.94, 1.08],

  /**
   * Least radius over which a cast shadow is averaged: texels of its map, from 1.
   * Fewer show the map's stairs.
   */
  texels: 3,

  /**
   * How far a second reflection of the surface's own colour tints its shade, 0 to
   * 1. Without it a shadow on a strong colour greys.
   */
  bounce: 0.2,

  /**
   * The rim that lamps behind the subject draw: its light, shares of the lit
   * colour, from 0, how far the surface has turned from the camera where it starts,
   * one minus the cosine, and the least cosine to the lamp.
   */
  rim: { light: 0.15, from: 0.8, lamp: 0.3 },

  /** Cosine to the camera's axis at which a lamp counts in full as before or behind the subject, above 0 to 1. */
  side: 0.3,

  /** Roughness, 0 to 1, up to which a surface shows its key as a spot, and from which none. */
  gloss: [0.3, 0.5],

  /** Least half angle of that spot, radians, up to pi / 2, so that a mirror still shows one. */
  spot: 0.17,

  /** Share of the surface's own tone that the spot covers, 0 to 1. */
  shine: 0.95,

  /**
   * Least half width of each step, in what it cuts: the cosine to the key and the
   * height on a mass, the open share of a cast shadow on a body and on a flat one,
   * the cosine of the spot, and the turn and the lamp of the rim. Above 0.
   */
  soft: { edge: 0.01, shadow: 0.06, flat: 0.12, spot: 0.0015, turn: 0.02, lamp: 0.03 },

  /** Light on a flat body in shadow, share of its lit tone, 0 to 1. */
  flat: 0.4,

  /** Tone of a drawn mark, share of its lit colour, 0 to 1. */
  ink: 0.5,

  /**
   * The band of light around a mass of fibres: its lower and upper height on the
   * mass, shares of its half height from -1 to 1, and what it multiplies the lit
   * colour by, from 1.
   */
  band: { from: 0.5, to: 0.62, light: 1.45 },

  /**
   * How far locks push the edges of shade and band, in cosines and in shares of
   * the half height, from 0.
   */
  locks: 0.3,

  /**
   * The drawn hairs of a mass of fibres: how far a lock is darker than those
   * around it, share of their tone from 0 to 1, and what the hair multiplies the
   * colour by.
   */
  strand: { depth: 0.16, tone: 0.55 },
} as const;
