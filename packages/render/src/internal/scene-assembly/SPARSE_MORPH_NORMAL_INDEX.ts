import * as THREE from "three";

/** Whole numbers up to this one are exact in a 16-bit float. */
const EXACT: number = 2048;

/** The first bit pattern that is a normal 16-bit float, 2^10. */
const FIRST_NORMAL: number = 1024;

/** Patterns of positive normal 16-bit floats, from 2^10 to 31 * 2^10. */
const PATTERNS: number = 30_720;

/**
 * The target index beside a morph normal, in the fourth channel of a texel of
 * 16-bit floats.
 *
 * Up to 2,049 targets the channel holds the index as a number. With more it
 * holds the index as a bit pattern, counted from the first normal float, since
 * a device may flush the patterns below to zero.
 *
 * @reference IEEE 754-2019, table 3.5: binary16 has 11 bits of precision.
 */
export const SPARSE_MORPH_NORMAL_INDEX = {
  /** Most targets of one region whose normals this can name. */
  limit: PATTERNS,

  /** Whether a region of so many targets names them by bit pattern. */
  byPattern: (targetCount: number): boolean => targetCount > EXACT + 1,

  /** Bits of the channel for one target. */
  write: (target: number, targetCount: number): number =>
    targetCount > EXACT + 1
      ? target + FIRST_NORMAL
      : THREE.DataUtils.toHalfFloat(target),

  /** The target the bits name. */
  read: (bits: number, targetCount: number): number =>
    targetCount > EXACT + 1
      ? bits - FIRST_NORMAL
      : Math.round(THREE.DataUtils.fromHalfFloat(bits)),
} as const;
