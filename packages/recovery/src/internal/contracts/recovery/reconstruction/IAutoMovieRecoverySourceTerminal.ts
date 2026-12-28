import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type {
  IAutoMovieRecoveryTerminalSeed,
} from "./IAutoMovieRecoveryTerminalSeed";

/** Observed end of a shape, followed from one saved closed source loop. */
export interface IAutoMovieRecoverySourceTerminal {
  /** Original closed-loop address and that publication's curve name. */
  seed: IAutoMovieRecoverySourceTerminal.ISeed;

  /** Whether the traced source component supports one isolated qualifying tip. */
  singleTipQualified: boolean;

  /**
   * Farthest traced coordinate in the seed's direction and the original source
   * vertices attaining it, or null.
   */
  extremum: IAutoMovieRecoverySourceTerminal.IExtremum | null;

  /**
   * Original critical events reached on the traced component, with available
   * physical brackets.
   */
  events: Array<IAutoMovieRecoverySourceTerminal.IEvent>;

  /** Additional observed critical coordinates and physical bracket planes. */
  coordinatesMm: number[];

  /**
   * Source terminal limitations from tracing, event qualification or bracket
   * admission.
   */
  diagnostics: string[];
}

/** Named shapes of `IAutoMovieRecoverySourceTerminal`. */
export namespace IAutoMovieRecoverySourceTerminal {
  /** The closed-loop seed address with its published curve name. */
  export interface ISeed extends IAutoMovieRecoveryTerminalSeed {
    /** Saved curve name of the seed's published closed loop. */
    curveName: string;
  }

  /** The `extremum` of `IAutoMovieRecoverySourceTerminal`. */
  export interface IExtremum {
    /**
     * Height of the end: the largest of the traced component, or the smallest
     * when followed downward, in millimetres.
     */
    coordinateMm: number;

    /** All registered source points at this height, in millimetres. */
    pointsMm: Readonly<AutoMovieVector3Tuple>[];
  }

  /** The `events` of `IAutoMovieRecoverySourceTerminal`. */
  export interface IEvent {
    /** Terminal-observation-local critical record name. */
    name: string;

    /** Exact signed observation height of the critical vertex in millimetres. */
    coordinateMm: number;

    /** Original registered Cartesian point of the source event. */
    pointMm: Readonly<AutoMovieVector3Tuple>;

    /** Observed count of lower components in the critical vertex link. */
    lowerComponents: number;

    /** Observed count of upper components in the critical vertex link. */
    upperComponents: number;

    /** Whether the source critical link qualifies as a manifold cycle. */
    manifold: boolean;

    /** Whether an incident source neighbor shares the same scalar level. */
    flat: boolean;

    /**
     * Whether the event's source link and critical bracket pass the regularity
     * checks.
     */
    regular: boolean;

    /** Measured lower physical bracket coordinate, or null when unavailable. */
    beforeMm: number | null;

    /** Measured upper physical bracket coordinate, or null when unavailable. */
    afterMm: number | null;
  }
}
