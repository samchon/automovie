/** Triangles shared by the frames of a cord with the same rings and sides. */
export interface ISoftPropCordTopology {
  readonly ringCount: number;
  readonly sides: number;
  readonly closed: boolean;
  readonly indices: number[];
}
