/** Mutable per-call work counters accumulated inside `writeShapeMorphDeltas`. */
export interface IShapeMorphWriteStats {
  geometriesDetached: number;
  morphLayoutsDetached: number;
  morphTargetsWritten: number;
  morphPosEntriesWritten: number;
  morphNormEntriesWritten: number;
  morphUploadBytes: number;
}
