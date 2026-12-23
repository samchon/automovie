/**
 * Widest spread of the light that the lookup is read at, in radians of the
 * sphere that the surface is taken for: radius times curvature.
 *
 * The lookup holds while the spread is small against that sphere. At a lid or a
 * nostril the curvature between two pixels is far higher, and red, which
 * spreads widest, would reach around the whole sphere and draw a red line.
 * ESTIMATE: three deviations of the spread stay within one radius.
 */
export const SUBSURFACE_SPREAD: number = 1 / 3;
