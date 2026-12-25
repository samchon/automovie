/** How the neutral skin carries one corner of the lattice round the cloth. */
export interface IGarmentBind {
  /** Skin rows of the face that holds the point of the skin nearest to the corner. */
  readonly rows: IGarmentBind.Vector;

  /** Barycentric shares of the nearest point. None is negative and they add up to one. */
  readonly shares: IGarmentBind.Vector;

  /** Way in metres from that point to the corner: along the face's first edge, off the face and across the edge. */
  readonly offset: IGarmentBind.Vector;
}
export namespace IGarmentBind {
  export type Vector = readonly [number, number, number];
}
