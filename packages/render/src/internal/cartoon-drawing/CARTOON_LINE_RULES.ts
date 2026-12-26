/**
 * Dimensionless screen-space thresholds for image-based contour and crease
 * extraction, expressed as shares and multiples of the drawn line width so any
 * subject filling the same part of a picture receives the same line weight.
 *
 * `step` and `crease` are the published defaults of `IAutoMovieRenderStyleLine`
 * and are overridden by the author's style. The remaining non-style-overridden
 * ratios (`lap`, `growth`, `stiff`, `sure`, `hold`, `held`, `end`, `beside`,
 * `bridge`, `rim`, `open`, `hole`, `wide`, `pore`, `within`, `soft`, `finest`)
 * are empirical NPR defaults rather than paper-prescribed constants.
 *
 * @reference Decaudin 1996, "Cartoon-Looking Rendering of 3D-Scenes", INRIA
 *   Research Report 2919: depth and normal discontinuity thresholds.
 * @reference Nienhaus and Döllner 2003, "Edge-Enhancement: An Algorithm for
 *   Real-Time Non-Photorealistic Rendering", Journal of WSCG 11(2): image-space
 *   id, depth and crease contours.
 * @reference Kang, Lee and Chui 2007, "Coherent Line Drawing", NPAR 43-50:
 *   tangent-aligned line integration and hysteresis thresholding.
 */
export const CARTOON_LINE_RULES = {
  /**
   * Depth that a body steps where a line starts: widths of the line before it thins
   * with the distance, above 0. A style's `step` replaces it.
   */
  step: 1.2,

  /**
   * Share of the step, above 0 to 1, by which one body lies before another where
   * a line starts. Two bodies meet at a border that a drawing shows sooner than a
   * bend within one, such as an eyelid on an eye or a hem on an arm.
   */
  lap: 0.25,

  /**
   * Angle that a body turns by at an edge that is drawn: degrees, above 0 and
   * under 180. A style's `crease` replaces it.
   */
  crease: 70,

  /**
   * How fast the strength of such an edge grows with its angle: thresholds for each
   * `crease` of angle, from 1. The angle is the same all along an edge.
   */
  growth: 4,

  /** How stiffly the walk along a line keeps its way at each pixel: weight of the way against one of the new pixel, from 0. */
  stiff: 8,

  /** Most strength of a step within one body, in thresholds: 1 to 2. */
  sure: 1.5,

  /** Half of the length over which a line must hold: widths of the line, above 0. */
  hold: 14,

  /** Longest walk, in one-pixel steps, after which the shader takes its mean. */
  walk: 64,

  /** Smallest Gaussian radius, pixels. A narrower bell shows the pixel grid. */
  sigma: 1.2,

  /** Half span of the truncated Gaussian filter in standard deviations. */
  span: 2.5,

  /** Minimum radius in pixels for the shader's disc to contain enough samples. */
  disc: 5,

  /**
   * Mean strength over that length from which a line appears and at which it is as
   * wide as the style says: 0 to 1. One half is a step at its threshold all along.
   * Between the two it tapers, as the stroke of a pen that is lifted.
   */
  held: [0.35, 0.55],

  /** Share of the strength of one side that the end of a line keeps, 0.5 to 1. */
  end: 0.65,

  /** Distance from an outline within which a line along it is left out: widths of the line, from 1. */
  beside: 2.5,

  /** Longest gap in a line that is closed, to each side: widths of the line, from 0. */
  bridge: 2.5,

  /**
   * Radius of the disc whose share of a mass is read: widths of the line, above
   * 0.5. A larger one draws a smoother rim.
   */
  rim: 2,

  /**
   * Share of the disc that must be background for the rim to be a line, 0 to 0.5:
   * a mass flows into the body that carries it, such as hair into a brow.
   */
  open: 0.12,

  /**
   * Share of the disc, 0.5 to 1, from which what lies behind a mass is in a hole
   * that is inked.
   */
  hole: 0.65,

  /**
   * How much wider than the rim's disc the disc is in which a hole is looked for,
   * from 1. A hole under about five lines across is inked.
   */
  wide: 3,

  /**
   * Share of that disc that is background, 0 to 0.5, under which a hole in a body
   * that is no mass is inked. The outline leaves little of such a hole.
   */
  pore: 0.1,

  /** Share of the disc that is mass, 0 to 1, from which a hole is looked for within a body. */
  within: 0.2,

  /** How far ink fades out beside `hole`, `pore` and the line on the rim of a mass, in the same shares of the disc, above 0. */
  soft: { hole: 0.05, pore: 0.04, rim: 0.06 },

  /** Narrowest line drawn at full strength, pixels. A finer one fades instead. */
  finest: 1.5,
} as const;
