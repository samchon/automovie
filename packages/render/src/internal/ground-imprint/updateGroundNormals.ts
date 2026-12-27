import * as THREE from "three";

/**
 * Rebuild the normals of the vertices of all changed triangles. Include the
 * surrounding faces in index order and round each addition to the buffer
 * precision, as BufferGeometry.computeVertexNormals does on the full grid.
 */
export function updateGroundNormals(
  geometry: THREE.BufferGeometry,
  columns: number,
  rows: number,
  minX: number,
  maxX: number,
  minZ: number,
  maxZ: number,
): void {
  const left: number = Math.max(0, minX - 1);
  const right: number = Math.min(columns - 1, maxX + 1);
  const near: number = Math.max(0, minZ - 1);
  const far: number = Math.min(rows - 1, maxZ + 1);
  const position = geometry.getAttribute("position");
  const normal = geometry.getAttribute("normal");
  const index = geometry.getIndex()!;
  const a: THREE.Vector3 = new THREE.Vector3();
  const b: THREE.Vector3 = new THREE.Vector3();
  const c: THREE.Vector3 = new THREE.Vector3();
  for (let row: number = near; row <= far; ++row)
    for (let col: number = left; col <= right; ++col)
      normal.setXYZ(row * columns + col, 0, 0, 0);

  function add(id: number): void {
    const row: number = Math.floor(id / columns);
    const col: number = id % columns;
    if (row < near || row > far || col < left || col > right) return;
    a.fromBufferAttribute(normal, id).add(c);
    normal.setXYZ(id, a.x, a.y, a.z);
  }

  for (
    let row: number = Math.max(near - 1, 0);
    row <= far && row + 1 < rows;
    ++row
  )
    for (
      let col: number = Math.max(left - 1, 0);
      col <= right && col + 1 < columns;
      ++col
    ) {
      const cell: number = (row * (columns - 1) + col) * 6;
      for (let i: number = cell; i < cell + 6; i += 3) {
        const x: number = index.getX(i);
        const y: number = index.getX(i + 1);
        const z: number = index.getX(i + 2);
        b.fromBufferAttribute(position, y);
        a.fromBufferAttribute(position, x).sub(b);
        c.fromBufferAttribute(position, z).sub(b).cross(a);
        add(x);
        add(y);
        add(z);
      }
    }
  for (let row: number = near; row <= far; ++row)
    for (let col: number = left; col <= right; ++col) {
      const id: number = row * columns + col;
      a.fromBufferAttribute(normal, id).normalize();
      normal.setXYZ(id, a.x, a.y, a.z);
    }
  normal.needsUpdate = true;
}
