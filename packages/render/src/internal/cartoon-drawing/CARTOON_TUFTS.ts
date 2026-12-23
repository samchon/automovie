/**
 * How a cut-out picture is read when its pieces join into one mass or one mark.
 *
 * `bias` reads the picture that many levels coarser than the pixel asks, so
 * coverage is that of a tuft instead of a hair, and `cut` is the share of
 * coverage from which the tuft is solid. A mass loses its thinnest fringe. A
 * mark keeps it, so that brows and lashes stay as full as they were.
 *
 * ESTIMATE: judged on stills of a clothed figure's head at 0.2 to 1.4 mm a pixel.
 */
export const CARTOON_TUFTS: Readonly<
  Record<"mass" | "ink", { readonly bias: string; readonly cut: string }>
> = {
  mass: { bias: "3.0", cut: "0.3" },
  ink: { bias: "2.0", cut: "0.3" },
};
;
