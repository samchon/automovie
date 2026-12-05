import type { IAutoMovieFormationSlotState } from "@automovie/interface";

import type { IChunkObject } from "./IChunkObject";

/**
 * One member a per-member cue names, found once at build rather than per frame.
 *
 * Authored sparse members are located once during construction; later updates
 * visit the captured exceptions. A named slot absent from the anonymous chunks,
 * including a promoted hero or an out-of-range index, has no anonymous instance
 * to write and contributes no exception. The host owns promoted heroes; this
 * record does not establish complete upstream cue admission.
 */
export interface ISlotException {
  /**
   * Zero-based slot inside the whole formation.
   */
  slot: number;

  /**
   * The chunk whose instance buffers hold this member.
   */
  chunk: IChunkObject;

  /**
   * This member's index inside that chunk's anonymous slots.
   */
  index: number;

  /**
   * This member's designed placement, kept so it can be re-derived cheaply.
   */
  designed: IChunkObject["slots"][number];

  /** The authored motion of this member at shot-local seconds. */
  sample: (t: number) => IAutoMovieFormationSlotState;

  /** The last placement written to every tier for this arrangement. */
  placement: ISlotExceptionPlacement | null;
}

/** The sampled slot state a written matrix encodes, and its culling reach. */
interface ISlotExceptionPlacement {
  /** Authored offset x the matrix encodes. */
  x: number;

  /** Authored offset y the matrix encodes. */
  y: number;

  /** Authored offset z the matrix encodes. */
  z: number;

  /** Authored facing offset the matrix encodes, in degrees. */
  facingOffsetDeg: number;

  /** Whether the matrix is written at unit or zero scale. */
  present: boolean;

  /** Distance from the chunk center, or zero when absent. */
  radius: number;
}
