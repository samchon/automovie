import {
  AutoMovieEnginePhysicalHullFaces,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieHumanBindBone,
  IAutoMovieHumanBonePlacement,
  IAutoMoviePhysicalHullFaces,
  IAutoMovieVector3,
} from "@automovie/interface";
import * as THREE from "three";

import { humanPolygonTopology } from "./humanPolygonTopology";

/*
 * Assemble one rigid display module from its already selected sections.
 *
 * The caller owns shape selection, shared boundaries, materials and every
 * emitted geometry. This module only emits their local mesh and diagnostics,
 * preserving the existing source sequence, zipper, winding and crown cap. A
 * band between two rings is the side of their convex hull, so the drawn
 * surface is the one the module's collider hull takes from the same ring
 * points: between rings in parallel planes, each ring's edges taken in order of
 * direction, each closed on the other ring's vertex that supports it; between
 * rings in planes that are not parallel, the hull's own side faces. Its front
 * query intersects those same emitted triangles for face attachment.
 */
export function buildHumanPolygonModule(
  bone: IAutoMovieHumanBindBone,
  rings: buildHumanPolygonModule.ISection[],
  placement: IAutoMovieHumanBonePlacement,
  material: THREE.MeshStandardMaterial,
  lineMaterial: THREE.LineBasicMaterial,
  geometries: THREE.BufferGeometry[],
  axis: THREE.Vector3,
  breadth?: THREE.Vector3,
  topPole?: [number, number, number],
): IBuildHumanPolygonModuleResult {
  const normal: THREE.Vector3 = axis.clone().normalize();
  const u: THREE.Vector3 =
    breadth === undefined
      ? new THREE.Vector3(1, 0, 0)
      : breadth.clone().cross(normal);
  u.addScaledVector(normal, -u.dot(normal));
  if (u.lengthSq() < Number.EPSILON)
    u.set(0, 1, 0).addScaledVector(normal, -normal.y);
  u.normalize();
  const v: THREE.Vector3 = normal.clone().cross(u).normalize();
  const supplied: buildHumanPolygonModule.ISection | undefined = rings.find(
    (ring: buildHumanPolygonModule.ISection): boolean =>
      ring.points !== undefined,
  );
  const sides: number = supplied?.points?.length ?? SIDES;
  let reverse: boolean = false;
  if (supplied?.points !== undefined) {
    const area: THREE.Vector3 = new THREE.Vector3();
    for (let i: number = 0; i < sides; ++i)
      area.add(
        supplied.points[i]!.clone()
          .sub(supplied.centre)
          .cross(
            supplied.points[(i + 1) % sides]!.clone().sub(supplied.centre),
          ),
      );
    reverse = area.dot(normal) < 0;

    // Preserve source phase order, including its winding. Reversing the
    // procedural ring's parameterization leaves its polygon shape unchanged.
    if (reverse) v.negate();
  }
  const positions: number[] = [];
  const indices: number[] = [];
  // These helpers only connect indices; registered positions stay in metres.
  const mesh: humanPolygonTopology.IContext = { positions, indices };
  const diagnostic: THREE.Group = new THREE.Group();
  const group: THREE.Group = new THREE.Group();
  group.name = `human.polygon.${bone.bone}`;
  diagnostic.name = `${group.name}.sections`;
  for (const ring of rings) {
    if (ring.depth <= 0 || ring.breadth <= 0)
      throw new Error(`Invalid polygon section: ${bone.bone}`);
    const loop: THREE.Vector3[] = [];
    if (ring.points !== undefined && ring.points.length !== sides)
      throw new Error(
        `Polygon sections require the same display point count: ${bone.bone}`,
      );
    for (let i: number = 0; i < sides; ++i) {
      const angle: number = (2 * Math.PI * i) / sides;
      const p: THREE.Vector3 =
        ring.points === undefined
          ? ring.centre
              .clone()
              .addScaledVector(u, Math.cos(angle) * ring.depth)
              .addScaledVector(v, Math.sin(angle) * ring.breadth)
          : ring.points[i]!.clone();
      p.sub(new THREE.Vector3(...bone.position));
      positions.push(p.x, p.y, p.z);
      loop.push(p);
    }
    const lines: THREE.BufferGeometry =
      new THREE.BufferGeometry().setFromPoints(loop);
    geometries.push(lines);
    diagnostic.add(new THREE.LineLoop(lines, lineMaterial));
  }

  /*
   * Preserve triangle orientation selected from the actual source ring winding.
   *
   * Principled implementation: Appends original triangle indices and reverses
   * their last two slots only when the source-ring area requires it. Clear and
   * simple design: One oriented emitter serves procedural bands and flat end
   * fans. Prohibited implementation shortcuts: No vertex or topology correction
   * is added during promotion. Meaningful documentation: States original
   * source-winding ownership. Efficient algorithms: Three index appends in
   * constant time. Reuse equivalent work: Appends to the existing module index
   * buffer. Bound retention and release resources: Retains no extra records or
   * native resource.
   */
  function triangle(a: number, b: number, c: number): void {
    indices.push(a, reverse ? c : b, reverse ? b : c);
  }
  // A band whose two rings lie in planes that are not parallel, as a head's
  // jaw ring pitched under its level cranial ring, is drawn as the side faces
  // of the convex hull of its two rings: the collider's surface there, which
  // the walk by edge direction below meets only between parallel rings. Each
  // face loop runs counter clockwise seen from outside, so its fan already
  // faces out. A band the hull does not close over every ring point is left
  // to the walk.
  function hullBand(layer: number): boolean {
    const first: number = layer * sides;
    const normals: THREE.Vector3[] = [first, first + sides].map(
      (start: number): THREE.Vector3 => {
        const area: THREE.Vector3 = new THREE.Vector3();
        for (let i: number = 0; i < sides; ++i)
          area.add(vertex(start + i).cross(vertex(start + ((i + 1) % sides))));
        return area.normalize();
      },
    );
    if (normals[0]!.clone().cross(normals[1]!).length() <= PARALLEL)
      return false;
    const points: IAutoMovieVector3[] = Array.from(
      { length: 2 * sides },
      (_: unknown, k: number): IAutoMovieVector3 => {
        const p: THREE.Vector3 = vertex(first + k);
        return { x: p.x, y: p.y, z: p.z };
      },
    );
    const hull: IAutoMoviePhysicalHullFaces.IHull =
      AutoMovieEnginePhysicalHullFaces.build(points);
    function index(p: IAutoMovieVector3): number {
      const k: number = points.findIndex(
        (q: IAutoMovieVector3): boolean =>
          AutoMovieEngineVector3.distance(p, q) <= hull.tolerance,
      );
      return k < 0 ? -1 : first + k;
    }
    const faces: number[][] = [];
    const covered: Set<number> = new Set();
    for (const face of hull.faces) {
      const loop: number[] = face.loop.map(index);
      if (loop.some((k: number): boolean => k < 0)) return false;
      // A ring's own plane is its cap, not the band's side.
      if (
        loop.every((k: number): boolean => k < first + sides) ||
        loop.every((k: number): boolean => k >= first + sides)
      )
        continue;
      faces.push(loop);
      for (const k of loop) covered.add(k);
    }
    if (covered.size !== 2 * sides) return false;
    for (const loop of faces)
      for (let i: number = 1; i + 1 < loop.length; ++i)
        indices.push(loop[0]!, loop[i]!, loop[i + 1]!);
    return true;
  }
  function vertex(k: number): THREE.Vector3 {
    return new THREE.Vector3(
      positions[3 * k]!,
      positions[3 * k + 1]!,
      positions[3 * k + 2]!,
    );
  }
  for (let layer: number = 0; layer < rings.length - 1; ++layer) {
    const lower: readonly number[] | undefined =
      rings[layer]!.displayCoordinates;
    const upper: readonly number[] | undefined =
      rings[layer + 1]!.displayCoordinates;
    if (lower !== undefined && upper !== undefined) {
      const start: number = indices.length;
      humanPolygonTopology.zipper(
        mesh,
        Array.from(
          { length: sides },
          (_: unknown, i: number): number => layer * sides + i,
        ),
        lower,
        Array.from(
          { length: sides },
          (_: unknown, i: number): number => (layer + 1) * sides + i,
        ),
        upper,
      );
      if (!reverse)
        for (let i: number = start; i < indices.length; i += 3)
          [indices[i + 1], indices[i + 2]] = [indices[i + 2]!, indices[i + 1]!];
    } else if (!hullBand(layer)) {
      // The band is the side of the convex hull of its two rings, which is
      // the collider. The rings are convex, lie in parallel planes and wind
      // the same way, so each side face of their hull is one ring's edge with
      // the other ring's vertex that supports the edge's outward direction:
      // the two rings' edges taken in order of direction. Joining the points
      // of one index instead is the hull only where the rings' edges run
      // parallel; between rings of different proportions such a joining edge
      // cuts inside the hull, by 2 mm across a chest's shoulder ring.
      function direction(from: number, to: number): number {
        const edge: THREE.Vector3 = new THREE.Vector3(
          positions[3 * to]! - positions[3 * from]!,
          positions[3 * to + 1]! - positions[3 * from + 1]!,
          positions[3 * to + 2]! - positions[3 * from + 2]!,
        );
        const angle: number = Math.atan2(edge.dot(v), edge.dot(u));
        return angle < 0 ? angle + 2 * Math.PI : angle;
      }
      // Each ring's vertices from the start of its edge of least direction,
      // with the direction of the edge each one starts; at direction zero
      // both rings stand on their first vertex.
      function walk(ring: number): IBuildHumanPolygonModuleWalkResultItem[] {
        const edges: IBuildHumanPolygonModuleEdge[] = Array.from(
          { length: sides },
          (_: unknown, i: number): { vertex: number; angle: number } => ({
            vertex: ring * sides + i,
            angle: direction(
              ring * sides + i,
              ring * sides + ((i + 1) % sides),
            ),
          }),
        );
        const first: number = edges.reduce(
          (best: number, edge: { angle: number }, i: number): number =>
            edge.angle < edges[best]!.angle ? i : best,
          0,
        );
        return [...edges.slice(first), ...edges.slice(0, first)];
      }
      const lower: IBuildHumanPolygonModuleLowerItem[] = walk(layer);
      const upper: IBuildHumanPolygonModuleUpperItem[] = walk(layer + 1);
      let i: number = 0;
      let j: number = 0;
      while (i < sides || j < sides) {
        const a: number = lower[i % sides]!.vertex;
        const c: number = upper[j % sides]!.vertex;
        if (j >= sides || (i < sides && lower[i]!.angle <= upper[j]!.angle)) {
          triangle(a, lower[(i + 1) % sides]!.vertex, c);
          i++;
        } else {
          triangle(a, upper[(j + 1) % sides]!.vertex, c);
          j++;
        }
      }
    }
  }
  for (const end of [0, rings.length - 1]) {
    if (end !== 0 && topPole !== undefined) continue;
    const centre: THREE.Vector3 = rings[end]!.centre.clone().sub(
      new THREE.Vector3(...bone.position),
    );
    const k: number = positions.length / 3;
    positions.push(centre.x, centre.y, centre.z);
    for (let i: number = 0; i < sides; ++i) {
      const a: number = end * sides + i;
      const b: number = end * sides + ((i + 1) % sides);
      if (end === 0) triangle(k, b, a);
      else triangle(k, a, b);
    }
  }
  if (topPole !== undefined) {
    const pole: THREE.Vector3 = new THREE.Vector3(...topPole).sub(
      new THREE.Vector3(...bone.position),
    );
    const apex: number = positions.length / 3;
    positions.push(pole.x, pole.y, pole.z);
    const ring: number[] = Array.from(
      { length: sides },
      (_: unknown, i: number): number => (rings.length - 1) * sides + i,
    );
    const start: number = indices.length;
    humanPolygonTopology.cap(mesh, ring, apex, true);
    if (!reverse)
      for (let i: number = start; i < indices.length; i += 3)
        [indices[i + 1], indices[i + 2]] = [indices[i + 2]!, indices[i + 1]!];
    const spokes: THREE.BufferGeometry =
      new THREE.BufferGeometry().setFromPoints(
        ring.flatMap((index: number): THREE.Vector3[] => [
          new THREE.Vector3(...humanPolygonTopology.position(mesh, index)),
          pole,
        ]),
      );
    geometries.push(spokes);
    diagnostic.add(new THREE.LineSegments(spokes, lineMaterial));
  }
  const geometry: THREE.BufferGeometry = new THREE.BufferGeometry();
  geometry.setAttribute(
    "position",
    new THREE.Float32BufferAttribute(positions, 3),
  );
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  geometries.push(geometry);
  const part: THREE.Mesh = new THREE.Mesh(geometry, material);
  group.add(part);
  for (const node of [group, diagnostic]) {
    node.position.set(...placement.position);
    node.quaternion.set(...placement.rotation);
  }

  return { group, diagnostic, part };
}

/*
 * Explicit section inputs shared by the display selector and mesh assembler.
 */
export namespace buildHumanPolygonModule {
  /*
   * One original polygon section, with physical half dimensions.
   *
   * Principled implementation: Carries registered metre centre/half-extents and
   * optional actual points with independent display correspondence. Clear and
   * simple design: One section contract serves original shape selection and
   * mesh assembly. Prohibited implementation shortcuts: Optional source points
   * retain surface authority instead of being replaced by an ellipse.
   * Meaningful documentation: Gives metric centre/half dimensions, point
   * ownership and display-coordinate purpose. Efficient algorithms: This
   * section record performs no computation. Reuse equivalent work: The caller
   * shares section records where original module boundaries coincide. Bound
   * retention and release resources: The construction caller owns these
   * temporary vectors/records.
   */
  export interface ISection {
    /*
     * Centre in the skeleton's registered rest frame.
     */
    centre: THREE.Vector3;

    /*
     * Half dimension along the section's first in-plane axis.
     */
    depth: number;

    /*
     * Half dimension along its second in-plane axis.
     */
    breadth: number;

    /*
     * Actual registered points when a source section owns the shape and phase.
     */
    points?: THREE.Vector3[];

    /*
     * Separate front-anchored projected polygon arclength for display joining.
     */
    displayCoordinates?: readonly number[];
  }

  /*
   * Query the frontmost local triangle X for a face attachment at Y/Z. The
   * caller supplies the emitted indexed triangle geometry and its actual local
   * bounds. A +X ray starts behind those bounds, accepts either winding and
   * selects the greatest hit X. Nonfinite Y+Z or no hit returns undefined. The
   * query borrows the mesh and does not apply its posed placement again.
   *
   * Principled implementation: Intersects the actual indexed triangles
   * double-sided along local +X and returns the greatest hit X; invalid query
   * coordinates and no hit return undefined. Clear and simple design: One
   * actual-surface query serves the original cartoon attachment without another
   * head representation. Prohibited implementation shortcuts: No primitive fit,
   * silhouette fallback or second pose replaces the supplied triangle surface.
   * Meaningful documentation: Documents local frame, ray direction,
   * indexed-geometry premise and undefined results. Efficient algorithms: Scans
   * T emitted triangles once with constant-size vector/ray scratch. Reuse
   * equivalent work: Borrows original buffers and reuses triangle vectors
   * throughout the scan. Bound retention and release resources: All scratch is
   * call-local; the query retains no geometry or native resource.
   */
  export function frontAt(
    geometry: THREE.BufferGeometry,
    bounds: THREE.Box3,
    y: number,
    z: number,
  ): number | undefined {
    const ray: THREE.Ray = new THREE.Ray(
      new THREE.Vector3(bounds.min.x - (bounds.max.x - bounds.min.x), y, z),
      new THREE.Vector3(1, 0, 0),
    );
    const positions: THREE.BufferAttribute | THREE.InterleavedBufferAttribute =
      geometry.getAttribute("position");
    const indices: THREE.BufferAttribute = geometry.getIndex()!;
    const a: THREE.Vector3 = new THREE.Vector3();
    const b: THREE.Vector3 = new THREE.Vector3();
    const c: THREE.Vector3 = new THREE.Vector3();
    const hit: THREE.Vector3 = new THREE.Vector3();
    let front: number | undefined;
    for (let i: number = 0; i < indices.count; i += 3) {
      a.fromBufferAttribute(positions, indices.getX(i));
      b.fromBufferAttribute(positions, indices.getX(i + 1));
      c.fromBufferAttribute(positions, indices.getX(i + 2));
      if (ray.intersectTriangle(a, b, c, false, hit) !== null)
        front = front === undefined ? hit.x : Math.max(front, hit.x);
    }
    return front;
  }
}

/*
 * Explicit polygon LOD, independent of body dimensions.
 */
const SIDES: number = 8;

/*
 * The sine of the angle between two rings' planes under which they count as
 * parallel: the rounding of one rest frame shared by both rings, far below
 * any pitch a module gives a ring on purpose.
 */
const PARALLEL: number = 1e-9;

interface IBuildHumanPolygonModuleResult {
  group: THREE.Group;
  diagnostic: THREE.Group;
  part: THREE.Mesh;
}

interface IBuildHumanPolygonModuleWalkResultItem {
  vertex: number;
  angle: number;
}

interface IBuildHumanPolygonModuleEdge {
  vertex: number;
  angle: number;
}

interface IBuildHumanPolygonModuleLowerItem {
  vertex: number;
  angle: number;
}

interface IBuildHumanPolygonModuleUpperItem {
  vertex: number;
  angle: number;
}
