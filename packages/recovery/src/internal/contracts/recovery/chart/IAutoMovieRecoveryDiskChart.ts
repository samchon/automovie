import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type {
  IAutoMovieRecoveryError,
} from "../../errors/IAutoMovieRecoveryError";

/**
 * Divide the border of one coherent private triangle disk into four sides.
 * A turn is measured within the surface, so a fold of the surface is no corner.
 * A maximum boundary turn meeting cornerDegrees anchors the chart, with stable
 * physical-key ties followed by the complete coherent cyclic key-word context;
 * indistinguishable contexts fail. Without a feature the smallest key anchors
 * it. Repeated physical keys require exactly equal coordinates; private
 * occurrences retain distinct ordinals, including paired cut edges and their
 * observations. The other corners are the next sharpest qualified turns; turns
 * that differ by less than cornerDegrees count alike, and the farthest one from
 * the chosen corners comes first. The longest side is halved until there are
 * four corners, which subdivides only the unique incident
 * boundary triangles. Coordinates remain millimetres in the input frame, and
 * input arrays are immutable. Sides are bottom/right/top/left, with top and
 * left reversed for increasing UV. Invalid incidence, links, orientation or
 * unrepresentable subdivision throws an explicit unsupported error. PL geometry
 * is preserved in real arithmetic; binary64 interpolation and global source
 * embedding are not certified. Keys, triangles and corner diagnostics remain
 * private fitting observations. Partial boundary-arc authority and all
 * field/consumer publication belong elsewhere.
 */

export namespace IAutoMovieRecoveryDiskChart {
  /**
   * Input observations and explicit numerical policy for `prepareDiskChart`.
   * Private immutable chart positions in physical millimetres.
   */

  export interface IInput {
    /** Private immutable chart positions in physical millimetres. */
    verticesMm: readonly Readonly<AutoMovieVector3Tuple>[];

    /** Private oriented triangle incidence of the admitted disk. */
    triangles: readonly (readonly [number, number, number])[];

    /**
     * Physical observation identities aligned with vertices, distinct from
     * coordinate equality.
     */
    vertexKeys: readonly string[];

    /** Coherently oriented complete disk boundary in vertex addresses. */
    boundaryCycle: readonly number[];

    /** Least physical turn in degrees that makes a corner. */
    cornerDegrees: number;
  }

  /**
   * Returned coefficient or observation state from `prepareDiskChart`. Physical
   * position in the registered millimetre frame; no coordinate matching or
   * source repair is implied.
   */

  export interface IResult {
    /** Private immutable chart positions in physical millimetres. */
    verticesMm: Readonly<AutoMovieVector3Tuple>[];

    /** Private oriented triangle incidence of the admitted disk. */
    triangles: [number, number, number][];

    /**
     * Physical observation identities aligned with vertices, distinct from
     * coordinate equality.
     */
    vertexKeys: string[];

    /**
     * Four oriented chart-side observation chains with every inserted corner.
     */
    sides: [number[], number[], number[], number[]];

    /**
     * Actual stable-key anchor choice, turn threshold and physical side
     * lengths.
     */
    cornerRule: IResultCornerRule;

    /** Ancestry and measured millimetre positions of the inserted corners. */
    insertedBoundaryVertices: IResultInsertedBoundaryVertice[];

    /** Settings that had no meaning, each with the value assumed for it. Absent when all had one. */
    findings?: readonly IAutoMovieRecoveryError.IAdmission[];
  }

  /** The `cornerRule` of `Result`. */
  export interface IResultCornerRule {
    /**
     * Stable physical identity selected as the boundary parameterization
     * origin.
     */
    anchorKey: string;

    /** Observed turning angle at the selected boundary anchor, in degrees. */
    anchorTurningDegrees: number;

    /** Declared degree threshold used to qualify a turning-angle feature. */
    featureThresholdDegrees: number;

    /**
     * Deterministic anchor policy actually used, distinguishing qualified
     * turning features from the key-only fallback.
     */
    selection:
      | "maximum-qualified-turn-then-key"
      | "minimum-key-without-qualified-turn";

    /**
     * Lengths of the four successive sides in millimetres.
     */
    sideLengthsMm: [number, number, number, number];

    /** Measured closed physical boundary length in millimetres. */
    perimeterMm: number;
  }

  /** One element of `insertedBoundaryVertices` of `Result`. */
  export interface IResultInsertedBoundaryVertice {
    /**
     * Zero-based ordinal in this record's owning cell, component or control
     * registry; it is not a source coordinate.
     */
    id: number;

    /**
     * Stable incidence identity used for deterministic registry lookup;
     * matching text does not imply coordinate equality.
     */
    key: string;

    /**
     * Ordered physical endpoint identities used to orient the interpolation
     * fraction.
     */
    edgeKeys: [string, string];

    /** Dimensionless interior fraction along the declared ordered edgeKeys pair. */
    fractionFromFirst: number;

    /**
     * Physical position in the registered millimetre frame; no coordinate
     * matching or source repair is implied.
     */
    pointMm: Readonly<AutoMovieVector3Tuple>;
  }
}
