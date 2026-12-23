/** What the faces around one vertex form. */
export interface IRecoveryVertexLink<Node> {
  /**
   * `circle` for one closed fan, as at an interior vertex of a surface, `path`
   * for one open fan, as at a border vertex, and `other` when the vertex is no
   * point of a surface.
   */
  kind: "circle" | "path" | "other";

  /** The nodes with one neighbour, in the order of the link. */
  ends: Node[];
}
