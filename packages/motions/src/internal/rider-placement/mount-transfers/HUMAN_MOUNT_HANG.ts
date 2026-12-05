/**
 * The thigh's direction from the hip when a foot hangs from a high seat, in
 * the sitter's frame with `x` outward: level ahead on a seat sat on with both
 * legs ahead, where the seat bears the thigh, and dropped and spread on one
 * sat astride (provisional; the shank hangs plumb under the knee).
 */
export const HUMAN_MOUNT_HANG: Readonly<
  Record<HANGEntryItem, readonly [number, number, number]>
> = {
  ahead: [0.05, 0, 1],
  astride: [0.5, -0.55, 0.67],
};

/**
 * The alternatives of `HANGEntryItem`'s site.
 */
type HANGEntryItem = "ahead" | "astride";
