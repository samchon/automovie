import type { AutoMovieExportFeature } from "@automovie/interface";

/** One track of a shot that a delivery may leave out. */
export interface IShotTrack {
  /** Capability that carries the track. */
  readonly feature: AutoMovieExportFeature;

  /** Scope and id pairs that find the track within its shot. */
  readonly path: readonly string[];

  /**
   * Shot seconds at which the track shows or sounds, each from the first up to
   * but without the second. Two equal seconds are an instant.
   */
  readonly shown: readonly (readonly [from: number, to: number])[];
}
