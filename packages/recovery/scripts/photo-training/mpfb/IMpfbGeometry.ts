/** Body-only OBJ topology with offsets into packed XYZ triples. */
export interface IMpfbGeometry {
  base: Float64Array;
  faces: number[][];
  sourceCount: number;
}
