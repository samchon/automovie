import * as THREE from "three";

import { explainUnreadMesh } from "../displayed-geometry/explainUnreadMesh";
import { isInstancedMesh } from "../three-kinds/isInstancedMesh";
import { isMesh } from "../three-kinds/isMesh";
import type { ISurfaceOutlineCell } from "./ISurfaceOutlineCell";
import type { ISurfaceOutlinePoint } from "./ISurfaceOutlinePoint";
import { SURFACE_GRAPHIC_FULL_BOX } from "./SURFACE_GRAPHIC_FULL_BOX";
import { SURFACE_GRAPHIC_KEY } from "./SURFACE_GRAPHIC_KEY";
import { clipSurfaceGraphicGeometry } from "./clipSurfaceGraphicGeometry";
import { createSurfaceGraphicQuad } from "./createSurfaceGraphicQuad";
import { cutSurfaceOutline } from "./cutSurfaceOutline";

/**
 * Find the drawn surface a graphic lies on, as triangles over its face.
 *
 * The surface starts at the triangle under the middle of the face and goes on
 * over the edges its triangles share, as far as they face the reader. So a label
 * takes the curve of the bottle, and neither the pane before a screen nor the
 * wall behind an open frame. A mesh that bends is read at rest, and each triangle
 * names its mesh and vertices for {@link followSurfaceGraphic}.
 *
 * @reference three.js 0.187.0 `examples/jsm/geometries/DecalGeometry.js` (MIT),
 *   which clips the triangles of a mesh to a projector box
 *
 * @param source The object whose meshes may carry the graphic.
 * @param root The graphic's root under that object, in its reading frame.
 * @param outline What of the face is drawn; absent, all of it.
 * @returns The triangles, or undefined when they do not carry the whole
 *   drawable face, which then stays a plane of its own.
 */
export function readSurfaceRelief(
  source: THREE.Object3D,
  root: THREE.Object3D,
  width: number,
  depth: number,
  outline?: readonly ISurfaceOutlinePoint[],
): readonly ISurfaceOutlineCell[] | undefined {
  root.updateWorldMatrix(true, false);
  if (root.matrixWorld.determinant() === 0) return undefined;
  const reading: THREE.Matrix4 = root.matrixWorld.clone().invert();
  const cells: ISurfaceOutlineCell[] = [];
  /** The cells on both sides of each edge, by the places of its ends. */
  const edges: Map<string, number[]> = new Map();
  const keys: (readonly [string, string, string])[] = [];
  /** Corners nearer than this are one, such as both ends of a turned seam. */
  const weld: number = Math.min(width, depth) * WELD_SHARE;

  function visit(object: THREE.Object3D): void {
    if (!object.visible || object.userData[SURFACE_GRAPHIC_KEY] === true)
      return;
    if (
      isMesh(object) &&
      !isInstancedMesh(object) &&
      explainUnreadMesh(object) === undefined
    )
      read(object);
    object.children.forEach(visit);
  }
  function read(mesh: THREE.Mesh): void {
    const position: THREE.BufferAttribute | THREE.InterleavedBufferAttribute | undefined =
      mesh.geometry.getAttribute("position");
    if (position === undefined) return;
    const normal: THREE.BufferAttribute | THREE.InterleavedBufferAttribute | undefined =
      mesh.geometry.getAttribute("normal");
    mesh.updateWorldMatrix(true, false);
    const place: THREE.Matrix4 = reading.clone().multiply(mesh.matrixWorld);
    const turn: THREE.Matrix3 = new THREE.Matrix3().getNormalMatrix(place);
    const mirrored: boolean = place.determinant() < 0;
    const both: boolean = [mesh.material].flat().every(
      ({ side }: THREE.Material): boolean => side === THREE.DoubleSide,
    );
    const index: THREE.BufferAttribute | null = mesh.geometry.getIndex();
    const count: number = index?.count ?? position.count;
    for (let i: number = 0; i + 2 < count; i += 3) {
      const corners: number[] = [0, 1, 2].map(
        (k: number): number => index?.getX(i + k) ?? i + k,
      );
      const points: THREE.Vector3[] = corners.map(
        (vertex: number): THREE.Vector3 =>
          new THREE.Vector3().fromBufferAttribute(position, vertex).applyMatrix4(
            place,
          ),
      );
      if (
        points.every(({ x }: THREE.Vector3): boolean => x < -width / 2) ||
        points.every(({ x }: THREE.Vector3): boolean => x > width / 2) ||
        points.every(({ z }: THREE.Vector3): boolean => z < -depth / 2) ||
        points.every(({ z }: THREE.Vector3): boolean => z > depth / 2)
      )
        continue;
      const flat: THREE.Vector3 = new THREE.Vector3()
        .subVectors(points[1]!, points[0]!)
        .cross(new THREE.Vector3().subVectors(points[2]!, points[0]!))
        .normalize();
      if (mirrored) flat.negate();
      const turned: number = both && flat.y < 0 ? -1 : 1;
      flat.multiplyScalar(turned);
      if (flat.y < LEAST_FACING) continue;
      const shades: THREE.Vector3[] = corners.map((
        vertex: number,
      ): THREE.Vector3 => {
        if (normal === undefined) return flat;
        const shade: THREE.Vector3 = new THREE.Vector3()
          .fromBufferAttribute(normal, vertex)
          .applyMatrix3(turn)
          .normalize()
          .multiplyScalar(turned);
        return shade.dot(flat) > 0 ? shade : flat;
      });
      // Seen from +Y a facing triangle turns clockwise in XZ, or the other way
      // when it is mirrored or shows its back.
      const order: readonly [number, number, number] =
        mirrored === (turned === -1) ? [0, 2, 1] : [0, 1, 2];
      const [a, b, c]: THREE.Vector2[] = order.map((k: number): THREE.Vector2 =>
        new THREE.Vector2(points[k]!.x, points[k]!.z));
      const places: string[] = points.map((point: THREE.Vector3): string =>
        point.toArray().map((value: number): number => Math.round(value / weld)).join(),
      );
      const borders: readonly [string, string, string] = [
        edgeKey(places[0]!, places[1]!),
        edgeKey(places[1]!, places[2]!),
        edgeKey(places[2]!, places[0]!),
      ];
      for (const border of borders) {
        const sides: number[] | undefined = edges.get(border);
        if (sides === undefined) edges.set(border, [cells.length]);
        else sides.push(cells.length);
      }
      keys.push(borders);
      cells.push({
        a: a!,
        b: b!,
        c: c!,
        relief: {
          heights: [
            points[order[0]]!.y,
            points[order[1]]!.y,
            points[order[2]]!.y,
          ],
          normals: [shades[order[0]]!, shades[order[1]]!, shades[order[2]]!],
          body: {
            mesh,
            vertices: [corners[order[0]]!, corners[order[1]]!, corners[order[2]]!],
            places: [places[order[0]]!, places[order[1]]!, places[order[2]]!],
          },
        },
      });
    }
  }
  visit(source);

  // The middle of what is drawn, which an outline may move off the origin.
  const parts: readonly ISurfaceOutlineCell[] | undefined =
    outline === undefined ? undefined : cutSurfaceOutline(outline);
  const middle: THREE.Vector2 =
    parts?.[0] === undefined
      ? new THREE.Vector2()
      : new THREE.Vector2().add(parts[0].a).add(parts[0].b).add(parts[0].c).divideScalar(
          3,
        );
  let first: number = -1;
  let gap: number = Math.min(width, depth) * GREATEST_GAP;
  cells.forEach((
    { a, b, c, relief }: ISurfaceOutlineCell,
    index: number,
  ): void => {
    const whole: number = cross(a, b, c);
    const shares: number[] = [cross(b, c, middle), cross(c, a, middle), cross(a, b, middle)]
      .map((area: number): number => area / whole);
    if (shares.some((share: number): boolean => share < 0)) return;
    const height: number = Math.abs(shares.reduce(
      (sum: number, share: number, k: number): number => sum + share * relief!.heights[k]!,
      0,
    ));
    if (height > gap) return;
    gap = height;
    first = index;
  });
  if (first < 0) return undefined;

  const reached: Set<number> = new Set([first]);
  for (const index of reached)
    for (const border of keys[index]!)
      for (const next of edges.get(border)!) reached.add(next);
  const surface: readonly ISurfaceOutlineCell[] = [...reached].map(
    (index: number): ISurfaceOutlineCell => cells[index]!,
  );

  let drawable: THREE.BufferGeometry = createSurfaceGraphicQuad(
    width,
    depth,
    SURFACE_GRAPHIC_FULL_BOX,
  );
  if (parts !== undefined)
    drawable = clipSurfaceGraphicGeometry(drawable, parts);
  const wanted: number = areaOf(drawable);
  const laid: THREE.BufferGeometry = clipSurfaceGraphicGeometry(
    drawable,
    surface,
  );
  const held: number = areaOf(laid);
  laid.dispose();
  return Math.abs(held - wanted) <= wanted * AREA_ROUNDING
    ? surface
    : undefined;
}

/** A picture is stretched twofold at most: the cosine of 60 degrees. */
const LEAST_FACING: number = 0.5;

/** A face farther off than this share of its shorter side lies on nothing. */
const GREATEST_GAP: number = 0.01;

/** The share of the shorter side of the face under which two corners meet. */
const WELD_SHARE: number = 1e-5;

/** Rounding of areas from stored single-precision corners. */
const AREA_ROUNDING: number = 1e-5;

function edgeKey(a: string, b: string): string {
  return a < b ? `${a}|${b}` : `${b}|${a}`;
}

function cross(a: THREE.Vector2, b: THREE.Vector2, c: THREE.Vector2): number {
  return (b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x);
}

/** Area of the geometry's projection on the face. */
function areaOf(geometry: THREE.BufferGeometry): number {
  const position: THREE.BufferAttribute | THREE.InterleavedBufferAttribute = geometry.getAttribute(
    "position",
  );
  const index: THREE.BufferAttribute | null = geometry.getIndex();
  const [a, b, c]: [THREE.Vector2, THREE.Vector2, THREE.Vector2] =
    [new THREE.Vector2(), new THREE.Vector2(), new THREE.Vector2()];
  let area: number = 0;
  for (let i: number = 0; i < (index?.count ?? position.count); i += 3) {
    [a, b, c].forEach((corner: THREE.Vector2, k: number): void => {
      const vertex: number = index?.getX(i + k) ?? i + k;
      corner.set(position.getX(vertex), position.getZ(vertex));
    });
    area += Math.abs(cross(a, b, c)) / 2;
  }
  return area;
}
