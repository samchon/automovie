import type {
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanPreparedPart,
} from "@automovie/interface";

/**
 * Prepared parts and motions written by hand: every list empty but those a test
 * fills.
 */
export namespace preparedMotion {
  /** A part of the fields given. */
  export function part(
    fields: Partial<IAutoMovieMotionHumanPreparedPart> = {},
  ): IAutoMovieMotionHumanPreparedPart {
    return {
      tracks: [],
      inputs: [],
      events: [],
      contacts: [],
      claims: [],
      defaults: [],
      variations: [],
      holds: [],
      wears: [],
      mounts: [],
      drives: [],
      launches: [],
      cues: [],
      weapons: [],
      limits: [],
      forces: [],
      flights: 0,
      ...fields,
    };
  }

  /** A motion of one second of the tracks given. */
  export function of(
    tracks: IAutoMovieMotionHumanPrepared["tracks"],
  ): IAutoMovieMotionHumanPrepared {
    return { ...part({ tracks }), end: 1, interrupts: {} };
  }
}
