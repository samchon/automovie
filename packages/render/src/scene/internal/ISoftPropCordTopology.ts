/** UVs and triangle winding shared by visible frames of the same ring count. */
export interface ISoftPropCordTopology {
  readonly ringCount: number;
  readonly uvs: number[];
  readonly indices: number[];
}
