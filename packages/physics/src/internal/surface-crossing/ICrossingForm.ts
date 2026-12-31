import type { AutoMovieGeometrySpatialSearchOperations } from "@automovie/geometry";

/** What never changes about a surface while it bends and moves. Parts of one form share it. */
export interface ICrossingForm {
  /** Triangles over welded vertices. Each vertex of one place is told by its first number. */
  readonly indices: Uint32Array;

  /** The lower and the higher vertex of each edge. */
  readonly edges: Uint32Array;

  /**
   * The edge at each side of each triangle, or -1 where an earlier triangle has it already, so
   * that each edge is asked once.
   */
  readonly owned: Int32Array;

  /**
   * The edges at which the surface ends: those that triangles do not run through as often one way
   * as the other. A closed surface has none.
   */
  readonly rims: Uint32Array;

  /** Where the neighbours of each vertex begin, and at last where they end. */
  readonly starts: Uint32Array;

  /** The neighbours of all vertices. */
  readonly neighbours: Uint32Array;

  /** The edge to each neighbour. */
  readonly links: Uint32Array;

  /** The vertices of each piece that hangs together. */
  readonly pieces: readonly Uint32Array[];

  /** The piece of each vertex, or -1 for one that no triangle uses. */
  readonly pieceOf: Int32Array;

  /** The tree of the triangles as they were given, whose division every part takes over. */
  readonly tree: AutoMovieGeometrySpatialSearchOperations.IRayHierarchy;
}
