import type * as THREE from "three";

/**
 * One motion of a figure's repertoire, baked into a rigid part-matrix table.
 *
 * A take carries the two numbers that decide how fast it is played as well as
 * the table that says what it looks like, because those numbers are properties
 * of the cycle itself: how far one turn of it carries a body, and how long one
 * turn of it lasts when nothing carries the body at all.
 *
 * A foot stays on the ground as well as it does in the motion, while the unit
 * goes evenly.
 */
export interface IAutoMovieRenderFormationCycleTake {
  /** Even samples across one cycle; sample `samples` wraps to sample zero. */
  samples: number;

  /**
   * Whether it is played once and holds its last sample, which is then the pose
   * at the end of the motion.
   */
  once: boolean;

  /** Name of the motion this take was baked from. */
  motion: string;

  /**
   * Ground meters one turn of this cycle carries a member: what the root of the
   * motion travels in its interval.
   *
   * Zero when the cycle carries a body nowhere, as an idle or a salute, and when
   * it is played once. Such a take is played on {@link periodSeconds} instead.
   */
  strideMeters: number;

  /** Seconds one turn takes when no ground drives it: the motion's own period. */
  periodSeconds: number;

  /**
   * Part matrices exactly as the texture stores them.
   *
   * `((part * 3 + row) * samples + sample) * 4 + column` reads one element of
   * the rest-to-posed matrix of `part` at `sample`. The bottom row is implied
   * rather than stored: a rigid part never shears the homogeneous coordinate.
   */
  matrices: Float32Array;

  /** GPU-side view of {@link matrices}. */
  texture: THREE.DataTexture;
}
