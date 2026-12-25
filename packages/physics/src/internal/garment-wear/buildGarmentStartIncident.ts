import type { IGarmentStartIncident } from "./IGarmentStartIncident";

/**
 * Build a compressed incident-face index so sparse clearance rounds can visit
 * only the faces attached to moving vertices in original ascending face order.
 *
 * @param faces Flat triangle index triples (`3 * faceIndex + 0..2`).
 * @param vertexCount Number of vertices indexed by `faces`.
 * @returns Compressed ascending incident-face lists per vertex.
 */
export function buildGarmentStartIncident(
  faces: readonly number[],
  vertexCount: number,
): IGarmentStartIncident {
  const faceCount: number = Math.floor(faces.length / 3);
  const offsets: Int32Array = new Int32Array(vertexCount + 1);
  for (let faceIndex: number = 0; faceIndex < faceCount; ++faceIndex) {
    const base: number = 3 * faceIndex;
    const i0: number = faces[base]!;
    const i1: number = faces[base + 1]!;
    const i2: number = faces[base + 2]!;
    if (i0 >= 0 && i0 < vertexCount) offsets[i0 + 1] = offsets[i0 + 1]! + 1;
    if (i1 !== i0 && i1 >= 0 && i1 < vertexCount)
      offsets[i1 + 1] = offsets[i1 + 1]! + 1;
    if (i2 !== i0 && i2 !== i1 && i2 >= 0 && i2 < vertexCount)
      offsets[i2 + 1] = offsets[i2 + 1]! + 1;
  }
  for (let v: number = 0; v < vertexCount; ++v)
    offsets[v + 1] = offsets[v + 1]! + offsets[v]!;
  const total: number = offsets[vertexCount]!;
  const incidentFaces: Int32Array = new Int32Array(total);
  const cursor: Int32Array = offsets.slice(0, vertexCount);
  for (let faceIndex: number = 0; faceIndex < faceCount; ++faceIndex) {
    const base: number = 3 * faceIndex;
    const i0: number = faces[base]!;
    const i1: number = faces[base + 1]!;
    const i2: number = faces[base + 2]!;
    if (i0 >= 0 && i0 < vertexCount) {
      const slot: number = cursor[i0]!;
      incidentFaces[slot] = faceIndex;
      cursor[i0] = slot + 1;
    }
    if (i1 !== i0 && i1 >= 0 && i1 < vertexCount) {
      const slot: number = cursor[i1]!;
      incidentFaces[slot] = faceIndex;
      cursor[i1] = slot + 1;
    }
    if (i2 !== i0 && i2 !== i1 && i2 >= 0 && i2 < vertexCount) {
      const slot: number = cursor[i2]!;
      incidentFaces[slot] = faceIndex;
      cursor[i2] = slot + 1;
    }
  }
  return { offsets, faces: incidentFaces, faceCount };
}
