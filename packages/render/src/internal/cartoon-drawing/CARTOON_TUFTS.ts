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
 * ESTIMATE: `full` and `far` were judged on stills of a clothed figure's head. What
 * they do to other pictures was measured on drawn cards of 512 texels that cut at
 * 0.3 and 0.5, for tufts from two to sixteen texels wide. A mass covers 1.05 to 1.5
 * times what a card of leaves covers, and 1.2 to 3 times a card of fur or hair, so
 * it closes gaps between strands and leaves gaps between leaves open. At a share of
 * one the same cards keep 0.8 to 1.05, and needles and brows only one half.
 */
export const CARTOON_TUFTS: Readonly<
  Record<"mass" | "ink", { readonly width: number; readonly full: number; readonly far: number }>
> = {
  mass: { width: 2, full: 0.6, far: 1 },
  ink: { width: 1.5, full: 0.6, far: 0.33 },
};
