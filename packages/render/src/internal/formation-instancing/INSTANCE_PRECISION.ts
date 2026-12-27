/** Rounding a matrix entry to binary32 costs at most half a unit in its last place. */
export const INSTANCE_PRECISION = {
  /** Half the spacing at one, for the relative error of normal entries. */
  relative: 1 / (1 << 24),
  /** The spacing throughout the subnormal range. */
  subnormal: 1 / Number(1n << 149n),
} as const;
