/**
 * How the pieces of a cut-out picture join into tufts.
 *
 * `width` is how wide a tuft is: widths of the line on the subject, from 0. A mass
 * loses its thinnest fringe. A mark keeps it, so that brows and lashes stay as
 * fine as they were.
 *
 * `full` is the share, above 0 and up to 1, of the coverage at which the material
 * cuts its own picture, from which the tuft is solid. At one the tufts cover what
 * the picture covers. Under one they are fuller, as an artist fills a mass that is
 * seen through in places.
 *
 * `far` is what that share falls to, 0 to 1 of itself, for a mark whose picture is
 * seen sixteen texels to a pixel. Its hairs are then finer than a pixel, and their
 * coverage is spread over the bare gaps.
 *
 * `width`, `full` and `far` are empirical NPR defaults rather than
 * paper-prescribed constants. Verified in `CARTOON_TUFTS.test.ts` at alpha
 * cutoffs 0.3 and 0.5: `mass.full` keeps open gaps between sparse leaves while
 * closing fine gaps between dense strands across mip levels 1 to 4, and
 * `ink.far` keeps a two-texel stroke visible at mip level 4 (16 texels per
 * pixel) where the unscaled `ink.full` threshold drops it.
 */
export const CARTOON_TUFTS: Readonly<
  Record<"mass" | "ink", { readonly width: number; readonly full: number; readonly far: number }>
> = {
  mass: { width: 2, full: 0.6, far: 1 },
  ink: { width: 1.5, full: 0.6, far: 0.33 },
};
