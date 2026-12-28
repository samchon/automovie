import type {
  IAutoMovieRecoveryInput,
} from "../reconstruction/IAutoMovieRecoveryInput";

/**
 * Callable preparation of source vertex aliases and original-face lookup
 * tables.
 */

export namespace IAutoMovieRecoveryMeshIncidencePreparation {
  /**
   * Result of the operation: Prepare original vertex and edge face incidence
   * over the supplied registered mesh.
   */
  export interface IResult {
    /**
     * Exact-position serialized key to first original coordinate address when
     * aliasing is selected.
     */
    aliases: Map<string, number>;

    /**
     * Original vertex to canonical original representative in aligned vertex
     * order.
     */
    canon: Int32Array;

    /** Borrowed original mesh geometry with the prepared canonical address map. */
    mesh: IResultMesh;

    /**
     * The original faces at each undirected edge between canonical vertices,
     * under the edge's number.
     */
    faceEdges: Map<number, Set<number>>;

    /** Canonical vertex addresses to original incident source faces. */
    vertexFaces: Map<number, Set<number>>;

    /** The number of an undirected edge in `faceEdges`, from its two vertices. */
    edgeKey: (a: number, b: number) => number;
  }

  /** The `mesh` of `IResult`. */
  export interface IResultMesh {
    /** Borrowed registered Cartesian positions in millimetres. */
    vertices: IAutoMovieRecoveryInput["verticesMm"];

    /** Borrowed original vertex-index triples in face ordinal order. */
    triangles: IAutoMovieRecoveryInput["triangles"];

    /** Canonical source vertex addresses reused by the returned incidence maps. */
    canon: Int32Array;
  }
}
