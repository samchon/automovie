/** Mutable per-call work counters accumulated inside `writeRestShapeGeometry`. */
export interface IShapeRestWriteStats {
  restPiecesWritten: number;
  geometriesDetached: number;
  restVerticesScattered: number;
  restUploadBytes: number;
  normalRecomputeParts: number;
}
