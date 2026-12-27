import type { AutoMovieVector3Tuple } from "@automovie/interface";

/**
 * A coherent triangle surface with any number of handles and borders, opened
 * into one disk along its own edges. analyzeMultiBoundaryChart verifies the
 * complete oriented boundary cycles, selects short loops and paths that join
 * them, and duplicates disconnected vertex fans. Positions stay in the original millimetre frame and
 * duplicated fans retain the same physical keys. The result preserves source
 * triangles for fitting and is not publishable reconstruction geometry;
 * unsupported topology or arithmetic throws.
 */

export namespace IAutoMovieRecoveryMultiBoundaryChart {
  /**
   * Immutable physical observations and complete oriented boundary cycles
   * admitted by `analyzeMultiBoundaryChart`.
   */

  export interface IInput {
    /**
     * Private physical positions in millimetres; returned positions include fan
     * duplicates.
     */
    verticesMm: readonly Readonly<AutoMovieVector3Tuple>[];

    /**
     * Private oriented incidence; returned triangles address the cut disk
     * vertices.
     */
    triangles: readonly (readonly [number, number, number])[];

    /**
     * Declared physical identities, including distinct cut-fan occurrences in
     * the result.
     */
    vertexKeys: readonly string[];

    /** All coherent boundary cycles of one orientable component; none if closed. */
    cycles: readonly (readonly number[])[];
  }

  /**
   * The cut observation disk, its physical source identities and independent
   * area-preservation measurement from `analyzeMultiBoundaryChart`.
   */

  export interface IResult {
    /**
     * Private physical positions in millimetres; returned positions include fan
     * duplicates.
     */
    verticesMm: Readonly<AutoMovieVector3Tuple>[];

    /**
     * Private oriented incidence; returned triangles address the cut disk
     * vertices.
     */
    triangles: [number, number, number][];

    /**
     * Declared physical identities, including distinct cut-fan occurrences in
     * the result.
     */
    vertexKeys: string[];

    /** Single coherent boundary of the resulting private cut disk. */
    boundaryCycle: number[];

    /** Source edges along which the surface is cut; zero for a disk. */
    cutEdges: number;

    /** Actual extra vertex occurrences introduced to separate cut banks. */
    duplicatedFanVertices: number;

    /** Measured returned minus input triangle area in square millimetres. */
    sourceAreaDifferenceMm2: number;
  }
}
