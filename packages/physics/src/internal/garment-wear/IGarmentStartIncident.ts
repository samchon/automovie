/**
 * Compressed incident-face index mapping each particle index to the sorted
 * ascending list of face indices that reference it.
 */
export interface IGarmentStartIncident {
  /** Prefix offsets into `faces`, length `vertexCount + 1`. */
  readonly offsets: Int32Array;
  /** Concatenated sorted unique face indices (`0 .. faceCount - 1`) per vertex. */
  readonly faces: Int32Array;
  /** Total number of complete triangles (`Math.floor(rawFaces.length / 3)`). */
  readonly faceCount: number;
}
