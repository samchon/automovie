/** Triangles shared by the frames of a cord with the same rings and sides. */
export interface ISoftPropCordTopology {
  readonly ringCount: number;
  readonly sides: number;

  /** Whether a flat fan closes each end. A closed cord and round ends have none. */
  readonly capped: boolean;

  readonly indices: number[];
}
