import * as THREE from "three";

/**
 * The local box a geometry draws as a closed, consistently wound, axis-aligned
 * box of twelve triangles, or null when it draws anything else.
 *
 * Every drawn vertex must sit exactly on a corner of the box, each face must be
 * split along one diagonal into two triangles, all twelve triangles must face
 * the same way and the draw range must take all of them. A missing, repeated,
 * flipped or degenerate triangle returns null, so a reader never takes a hole
 * for cover. Indexed and plain triangle lists are read alike, in O(36).
 */
export function readClosedBox(
  geometry: THREE.BufferGeometry,
): THREE.Box3 | null {
  const position = geometry.getAttribute("position");
  if (
    !(position instanceof THREE.BufferAttribute) ||
    !(position.array instanceof Float32Array) ||
    position.gpuType !== THREE.FloatType ||
    position.itemSize !== 3 ||
    position.normalized
  )
    return null;
  const index: THREE.BufferAttribute | null = geometry.index;
  // WebGL2 takes the largest unsigned element as a primitive restart even
  // when the position buffer has a vertex at that address.
  let restart: number = Infinity;
  if (index !== null) {
    if (index.itemSize !== 1 || index.normalized) return null;
    if (index.array instanceof Uint8Array) restart = 0xff;
    else if (index.array instanceof Uint16Array) restart = 0xffff;
    else if (index.array instanceof Uint32Array) restart = 0xffffffff;
    else return null;
  }
  if ((index === null ? position.count : index.count) !== CORNERS) return null;
  if (geometry.drawRange.start !== 0 || !(geometry.drawRange.count >= CORNERS))
    return null;

  const box: THREE.Box3 = new THREE.Box3();
  const points: THREE.Vector3[] = [];
  for (let at: number = 0; at < CORNERS; ++at) {
    const vertex: number = index === null ? at : index.getX(at);
    if (vertex === restart || vertex >= position.count) return null;
    const point: THREE.Vector3 = new THREE.Vector3().fromBufferAttribute(
      position,
      vertex,
    );
    if (!Number.isFinite(point.x + point.y + point.z)) return null;
    points.push(point);
    box.expandByPoint(point);
  }
  const min: readonly number[] = box.min.toArray();
  const max: readonly number[] = box.max.toArray();
  if (!AXES.every((axis: number): boolean => min[axis]! < max[axis]!))
    return null;

  // Bit `axis` of a corner code tells which side of the box the corner is on.
  const codes: number[] = [];
  for (const point of points) {
    let code: number = 0;
    for (const axis of AXES) {
      const value: number = point.getComponent(axis);
      if (value === max[axis]) code |= 1 << axis;
      else if (value !== min[axis]) return null;
    }
    codes.push(code);
  }

  const faces: number[][] = [[], [], [], [], [], []];
  const normal: THREE.Vector3 = new THREE.Vector3();
  const edge: THREE.Vector3 = new THREE.Vector3();
  let winding: number = 0;
  for (let at: number = 0; at < CORNERS; at += 3) {
    const a: number = codes[at]!;
    const b: number = codes[at + 1]!;
    const c: number = codes[at + 2]!;
    if (a === b || b === c || a === c) return null;
    const high: number = a & b & c;
    const flat: number = high | (~(a | b | c) & 7);
    // Three distinct corners share at most one side; none means a diagonal cut.
    if (flat === 0) return null;
    const axis: number = flat === 1 ? 0 : flat === 2 ? 1 : 2;
    const outward: number = high === 0 ? -1 : 1;
    normal
      .subVectors(points[at + 1]!, points[at]!)
      .cross(edge.subVectors(points[at + 2]!, points[at]!));
    const sign: number = Math.sign(normal.getComponent(axis)) * outward;
    if (sign === 0 || (winding !== 0 && sign !== winding)) return null;
    winding = sign;
    faces[axis * 2 + (high === 0 ? 0 : 1)]!.push(
      (1 << a) | (1 << b) | (1 << c),
    );
  }
  for (const face of faces) {
    if (face.length !== 2) return null;
    // Two halves of a face share a diagonal: two corners differing on two axes.
    const shared: number = face[0]! & face[1]!;
    if (!DIAGONALS.has(shared)) return null;
  }
  return box;
}

const CORNERS: number = 36;
const AXES: readonly number[] = [0, 1, 2];
/** Corner-code sets holding exactly two corners that differ on two axes. */
const DIAGONALS: ReadonlySet<number> = new Set(
  [0, 1, 2, 3, 4, 5, 6, 7].flatMap((a: number): number[] =>
    [3, 5, 6].map((turn: number): number => (1 << a) | (1 << (a ^ turn))),
  ),
);
