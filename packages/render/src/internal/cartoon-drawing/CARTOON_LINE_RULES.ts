/**
 * Where a cartoon's lines start, in shares and in widths of the line on its
 * subject, so that a coin and a building that fill the same part of a picture are
 * drawn alike.
 *
 * ESTIMATE: every number was judged on stills of one clothed figure and of plain
 * objects. A style replaces the two that are taste.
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

  /** Half of the length over which a line must hold: widths of the line, above 0. */
  hold: 8,

  /**
   * Mean strength over that length from which a line appears and at which it is as
   * wide as the style says: 0 to 1. One half is a step at its threshold all along.
   * Between the two it tapers, as the stroke of a pen that is lifted.
   */
  held: [0.25, 0.45],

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

  /** Narrowest line drawn at full strength, pixels. A finer one fades instead. */
  finest: 1.5,
} as const;
