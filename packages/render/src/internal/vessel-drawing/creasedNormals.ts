import { AutoMovieGeometryMath } from "@automovie/geometry";

/** Cosine of the angle from which two faces meet in an edge that is seen: 45 degrees. */
const CREASE: number = Math.SQRT1_2;

/**
 * Give each corner of loose triangles the mean normal of the faces that meet there, by
 * their areas. A face that leans further than a crease away from its own does not count.
 *
 * @param corners Nine numbers for each triangle, metres.
 * @returns Three numbers for each corner.
 */
export function creasedNormals(corners: ArrayLike<number>): Float32Array {
  const cornerCount: number = (corners.length / 3) | 0;
  const faceCount: number = (corners.length / 9) | 0;
  const normals: Float32Array = new Float32Array(corners.length);
  if (faceCount === 0) return normals;

  const faceNormals: Float64Array = new Float64Array(faceCount * 3);
  const sizes: Float64Array = new Float64Array(faceCount);
  // Quantized micrometre corner spatial hash -> distinct place groups -> linked list of incident faces.
  const buckets: Map<number, number> = new Map();
  const groupX: Float64Array = new Float64Array(cornerCount);
  const groupY: Float64Array = new Float64Array(cornerCount);
  const groupZ: Float64Array = new Float64Array(cornerCount);
  const groupNext: Int32Array = new Int32Array(cornerCount).fill(-1);
  const groupFaceHead: Int32Array = new Int32Array(cornerCount).fill(-1);
  const cornerGroup: Int32Array = new Int32Array(cornerCount);
  const nodeFace: Int32Array = new Int32Array(cornerCount);
  const nodeNext: Int32Array = new Int32Array(cornerCount).fill(-1);
  let groupCount: number = 0;

  for (let face: number = 0; face < faceCount; ++face) {
    const at: number = face * 9;
    const x0: number = corners[at]!;
    const y0: number = corners[at + 1]!;
    const z0: number = corners[at + 2]!;
    const ax: number = corners[at + 3]! - x0;
    const ay: number = corners[at + 4]! - y0;
    const az: number = corners[at + 5]! - z0;
    const bx: number = corners[at + 6]! - x0;
    const by: number = corners[at + 7]! - y0;
    const bz: number = corners[at + 8]! - z0;
    const fnx: number = ay * bz - az * by;
    const fny: number = az * bx - ax * bz;
    const fnz: number = ax * by - ay * bx;
    const f3: number = face * 3;
    faceNormals[f3] = fnx;
    faceNormals[f3 + 1] = fny;
    faceNormals[f3 + 2] = fnz;
    sizes[face] = AutoMovieGeometryMath.hypot(fnx, fny, fnz);

    for (let k: number = 0; k < 3; ++k) {
      const corner: number = face * 3 + k;
      const base: number = at + k * 3;
      const qx: number = Math.round(corners[base]! * 1e6) + 0;
      const qy: number = Math.round(corners[base + 1]! * 1e6) + 0;
      const qz: number = Math.round(corners[base + 2]! * 1e6) + 0;
      const hash: number =
        (Math.imul(qx | 0, 73856093) ^
          Math.imul(qy | 0, 19349663) ^
          Math.imul(qz | 0, 83492791)) |
        0;
      let group: number = buckets.get(hash) ?? -1;
      while (
        group !== -1 &&
        (groupX[group] !== qx || groupY[group] !== qy || groupZ[group] !== qz)
      )
        group = groupNext[group]!;
      if (group === -1) {
        group = groupCount++;
        groupX[group] = qx;
        groupY[group] = qy;
        groupZ[group] = qz;
        groupNext[group] = buckets.get(hash) ?? -1;
        buckets.set(hash, group);
      }
      cornerGroup[corner] = group;
      nodeFace[corner] = face;
      nodeNext[corner] = groupFaceHead[group]!;
      groupFaceHead[group] = corner;
    }
  }

  for (let corner: number = 0; corner < cornerCount; ++corner) {
    const ownFace: number = (corner / 3) | 0;
    const own3: number = ownFace * 3;
    const ox: number = faceNormals[own3]!;
    const oy: number = faceNormals[own3 + 1]!;
    const oz: number = faceNormals[own3 + 2]!;
    const size: number = sizes[ownFace]!;
    let sx: number = 0;
    let sy: number = 0;
    let sz: number = 0;
    for (
      let node: number = groupFaceHead[cornerGroup[corner]!]!;
      node !== -1;
      node = nodeNext[node]!
    ) {
      const otherFace: number = nodeFace[node]!;
      const other3: number = otherFace * 3;
      const fx: number = faceNormals[other3]!;
      const fy: number = faceNormals[other3 + 1]!;
      const fz: number = faceNormals[other3 + 2]!;
      const along: number = ox * fx + oy * fy + oz * fz;
      if (along < CREASE * size * sizes[otherFace]!) continue;
      sx += fx;
      sy += fy;
      sz += fz;
    }
    const length: number = AutoMovieGeometryMath.hypot(sx, sy, sz) || 1;
    const out: number = corner * 3;
    normals[out] = sx / length;
    normals[out + 1] = sy / length;
    normals[out + 2] = sz / length;
  }
  return normals;
}
