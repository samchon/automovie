import { AutoMovieGeometrySpatialSearchOperations } from "@automovie/geometry";
import * as THREE from "three";

/**
 * Search a settled stock mesh for a first opaque crossing. Use the same
 * local triangle test and world distance as Mesh.raycast. No UV, normal or
 * hit list is needed. A custom vertex reader or raycast stays with its owner.
 */
export function prepareSightTree(
  mesh: THREE.Mesh,
  hides: (material: THREE.Material | undefined) => boolean,
): ((caster: THREE.Raycaster) => boolean) | null {
  const { geometry, material, matrixWorld } = mesh;
  const position = geometry.getAttribute("position");
  if (!position) return null;
  const { index, drawRange } = geometry;
  const count = index?.count ?? position.count;
  const begin = Math.max(0, drawRange.start);
  const end = Math.min(count, drawRange.start + drawRange.count);
  if (end - begin <= 3 || !Number.isInteger(begin) || !Number.isInteger(end) ||
    (end - begin) % 3 !== 0) return null;
  if (Array.isArray(material) && (begin % 3 !== 0 ||
    geometry.groups.some(({ start, count: size, materialIndex }) =>
      start % 3 !== 0 || size % 3 !== 0 || materialIndex === undefined || !material[materialIndex],
    ))) return null;
  if (geometry.boundingSphere === null) geometry.computeBoundingSphere();
  const sphere = geometry.boundingSphere!.clone().applyMatrix4(matrixWorld);
  const inverse = new THREE.Matrix4().copy(matrixWorld).invert();
  const ray = new THREE.Ray();
  const hit = new THREE.Vector3();
  const a = new THREE.Vector3();
  const b = new THREE.Vector3();
  const c = new THREE.Vector3();
  const bounds = new THREE.Box3();

  // Do not prepare triangles for a mesh missed by every ray. Different
  // groups may cover the same triangle with different material sides.
  function prepare() {
    const vertices: number[] = [];
    const triangles: number[] = [];
    const sides: THREE.Side[] = [];
    const numbers = new Map<number, number>();
    function append(first: number, after: number, side: THREE.Side): void {
      for (let i = first; i < after; i += 3) {
        sides.push(side);
        for (let j = i; j < i + 3; ++j) {
          const original = index === null ? j : index.getX(j);
          let vertex = numbers.get(original);
          if (vertex === undefined) {
            vertex = numbers.size;
            numbers.set(original, vertex);
            mesh.getVertexPosition(original, a);
            vertices.push(a.x, a.y, a.z);
          }
          triangles.push(vertex);
        }
      }
    }
    if (Array.isArray(material)) {
      for (const group of geometry.groups) {
        const drawn = material[group.materialIndex ?? 0]!;
        if (hides(drawn))
          append(Math.max(group.start, begin), Math.min(group.start + group.count, end), drawn.side);
      }
    } else append(begin, end, material.side);
    return {
      sides,
      tree: triangles.length === 0 ? null :
        AutoMovieGeometrySpatialSearchOperations.buildRayHierarchy(vertices, triangles),
    };
  }

  let prepared: ReturnType<typeof prepare> | undefined;
  return (caster): boolean => {
    if (!sphere.containsPoint(caster.ray.origin) &&
      (caster.ray.intersectSphere(sphere, hit) === null ||
        caster.ray.origin.distanceToSquared(hit) > caster.far * caster.far)) return false;
    ray.copy(caster.ray).applyMatrix4(inverse);
    if (geometry.boundingBox && !ray.intersectsBox(geometry.boundingBox)) return false;
    prepared ??= prepare();
    const { tree, sides } = prepared;
    if (tree === null) return false;
    const { box, corner, order, leftChild, rightChild, first, span } = tree;
    function crosses(node: number): boolean {
      bounds.min.fromArray(box, 6 * node);
      bounds.max.fromArray(box, 6 * node + 3);
      if (!ray.intersectsBox(bounds)) return false;
      const left = leftChild[node]!;
      if (left >= 0) return crosses(left) || crosses(rightChild[node]!);
      const after = first[node]! + span[node]!;
      for (let i = first[node]!; i < after; ++i) {
        a.fromArray(corner, 9 * i);
        b.fromArray(corner, 9 * i + 3);
        c.fromArray(corner, 9 * i + 6);
        const side = sides[order[i]!]!;
        const point = side === THREE.BackSide
          ? ray.intersectTriangle(c, b, a, true, hit)
          : ray.intersectTriangle(a, b, c, side === THREE.FrontSide, hit);
        if (point === null) continue;
        const distance = caster.ray.origin.distanceTo(point.applyMatrix4(matrixWorld));
        if (distance >= caster.near && distance <= caster.far) return true;
      }
      return false;
    }
    return crosses(0);
  };
}
