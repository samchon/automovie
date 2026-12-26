/** Where one vertex of a surface overlay lies on a triangle of its carrier mesh. */
export interface ISurfaceCarrierAnchor {
  /** Three vertex indices of the carrier geometry. */
  readonly corners: readonly [number, number, number];

  /** Barycentric shares of those three corners, summing to one. */
  readonly shares: readonly [number, number, number];
}
