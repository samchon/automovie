/**
 * Rebase one bound contact projection onto a new rest shape (#5154).
 *
 * Contact writes absolute positions and normals: the rest value plus the
 * projected displacement. After a rest-shape update the write bases must read
 * the new rest or displaced vertices would snap back to the old one. The
 * prepared rest-surface factory the projection measures against stays the
 * template's bake during a drag, the bone-local approximation the issue
 * admits; the exact re-bake is the commit-time path of #5150.
 */
export interface IContactRestUpdate {
  /**
   * @param positions New rest positions in the source mesh's vertex order.
   * @param normals New rest normals in the same order, or null to keep the
   *   present normal write base.
   */
  (positions: ArrayLike<number>, normals: ArrayLike<number> | null): void;
}
