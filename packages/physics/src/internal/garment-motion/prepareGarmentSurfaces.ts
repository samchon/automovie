import {
  AutoMovieGeometryMeshInspectionOperations as Inspection,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometryRotationOperations as Rotations,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  IAutoMovieConstraintError,
  IAutoMovieMotionIndexedCloth,
  IAutoMovieQuaternion,
  IAutoMovieResult,
  IAutoMovieRigidTransform as Frame,
  IAutoMovieSoftBodyBoundarySample,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMoviePhysicsGarmentMotion as Motion } from "../../garment/AutoMoviePhysicsGarmentMotion";
import type { IGarmentObstacle } from "../garment-barrier/IGarmentObstacle";
import { GARMENT_ACTIVATION } from "../garment-wear/GARMENT_ACTIVATION";
import { placementError } from "../inspection/placementError";
import type { IGarmentBodyMesh } from "./IGarmentBodyMesh";
import type { IGarmentBodySpan } from "./IGarmentBodySpan";
import { meshGarmentBody } from "./meshGarmentBody";
import { shrinkGarmentBody } from "./shrinkGarmentBody";

/** A surface beside the cloth and where its vertices stand. */
interface ISurface {
  readonly name: string;
  readonly mesh: IGarmentBodyMesh;
  readonly clearance: number;
  /** Whether it encloses a volume, and so can grow out of its centre. */
  readonly solid: boolean;
  /** Where it begins, for a surface that does not begin beside the first frames. */
  readonly start?: readonly number[];
  /**
   * Write its vertices for one set of the wearer's frames and one boundary sample, or
   * for an approach pose.
   */
  readonly write: (frames: readonly Frame[], step: number, xyz: Float64Array, at: number, approach?: number) => void;
}

/**
 * Gather what a worn cloth can touch, as surfaces whose vertices move in one array.
 *
 * Contact keeps the cloth on its side of a surface, so it has to begin outside. The
 * drawn body is not the skin that the garment was fitted on, and parts of it may reach
 * through the cloth. Every body therefore begins at the share of its size that leaves
 * the cloth free, and grows from there. A garment underneath begins where it was fitted,
 * already clear of this one.
 *
 * Whether the cloth surrounds a solid is read from the winding number of the cloth
 * about the solid's centre: Jacobson et al., "Robust Inside-Outside Segmentation using
 * Generalized Winding Numbers" (2013), section 3, where an open surface surrounds the
 * points above one half.
 *
 * @param start Cloth positions beside the first frames of the approach.
 * @param spacing Mean metres between neighbouring vertices of the cloth.
 */
export function prepareGarmentSurfaces(
  domain: IAutoMovieMotionIndexedCloth,
  boundaries: readonly IAutoMovieSoftBodyBoundarySample[],
  worn: Motion.IWorn,
  start: Float64Array,
  spacing: number,
  below: readonly Motion.ILayer[] = [],
): IAutoMovieResult<{
  /** The surfaces where they begin. */
  surfaces: IGarmentObstacle[];
  /** The convex bodies among them. */
  bodies: IGarmentBodySpan[];
  /** Vertices of all surfaces for the wearer's frames and a boundary step, or an approach pose. */
  at: (frames: readonly Frame[], step: number, approach?: number) => Float64Array;
}, IAutoMovieConstraintError, null> {
  const errors: IAutoMovieConstraintError[] = [];
  const first: readonly Frame[] = worn.approach[0]!;
  const half: number = worn.fabric.thickness / 2;
  const list: ISurface[] = [];

  const winding = Inspection.createMeshWindingQuery({
    positions: Array.from(start), indices: [...domain.indices], normals: null, uvs: null, skin: null,
  });
  const bodies = worn.solids.map((solid) => solid.shapes.map((shape) => meshGarmentBody(shape, spacing)));
  const covered: Set<string> = new Set(worn.solids.flatMap(({ id }, i) => {
    const points: IAutoMovieVector3[] = bodies[i]!.flatMap((mesh) => mesh.points);
    if (!points.length) return [];
    return winding(V.toTuple(Rigid.preparePoint(first[i]!)(V.mean(points)))).inside ? [id] : [];
  }));
  for (const [i, { id, parent }] of worn.solids.entries()) {
    const joined: boolean = covered.has(id) || (parent !== null && covered.has(parent)) ||
      worn.solids.some((other) => other.parent === id && covered.has(other.id));
    if (!joined) continue;
    for (const mesh of bodies[i]!)
      list.push({ name: id, mesh, clearance: worn.clearance, solid: true, write: (frames, _step, xyz, at) => {
        const place = Rigid.preparePoint(frames[i]!);
        for (const [k, point] of mesh.points.entries()) set(xyz, at + k, place(point));
      } });
  }

  for (const { id, indices, thickness, start: positions, history } of below)
    list.push({
      name: id, clearance: half + thickness / 2, solid: false, start: positions,
      mesh: { indices, points: Array.from({ length: positions.length / 3 }, (_, k) =>
        ({ x: positions[3 * k]!, y: positions[3 * k + 1]!, z: positions[3 * k + 2]! })) },
      write: (_frames, step, xyz, at, approach) => {
        xyz.set(approach === undefined ? history.frames[step]! : history.approach[approach]!, 3 * at);
      },
    });

  for (const one of domain.colliders) {
    if (one.kind === "plane") {
      const mesh: IGarmentBodyMesh | null = spread(one.normal, one.offset, start, worn);
      if (mesh) list.push({ name: one.id, mesh, clearance: half, solid: false, write: still(mesh) });
      else errors.push(placementError("colliders[" + one.id + "]", one.offset, "a plane below the fitted cloth"));
    } else if (one.kind === "body-capsule") {
      if (one.actor !== worn.wearer) list.push(follow(one.id, boundaries, spacing, half));
    } else {
      const base = { id: one.id, material: "" };
      const mesh: IGarmentBodyMesh = meshGarmentBody(one.kind === "box"
        ? { ...base, kind: "box", halfExtents: V.scale(V.subtract(one.max, one.min), 0.5),
          transform: { position: V.scale(V.add(one.min, one.max), 0.5), rotation: Q.identity() } }
        : { ...base, kind: "sphere", radius: one.radius,
          transform: { position: one.center, rotation: Q.identity() } }, spacing);
      list.push({ name: one.id, mesh, clearance: half, solid: true, write: still(mesh) });
    }
  }
  if (errors.length) return { success: false, value: null, errors };

  const size: number = list.reduce((sum, { mesh }) => sum + mesh.points.length, 0);
  function at(frames: readonly Frame[], step: number, approach?: number): Float64Array {
    const xyz: Float64Array = new Float64Array(3 * size);
    let from: number = 0;
    for (const { mesh, write } of list) {
      write(frames, step, xyz, from, approach);
      from += mesh.points.length;
    }
    return xyz;
  }
  const surfaces: IGarmentObstacle[] = [];
  const spans: IGarmentBodySpan[] = [];
  const full: Float64Array = at(first, 0, 0);
  let from: number = 0;
  for (const { name, mesh, clearance, solid, start: own } of list) {
    const count: number = mesh.points.length;
    const positions: Float64Array = own ? Float64Array.from(own) : full.slice(3 * from, 3 * (from + count));
    if (solid) {
      spans.push({ from, count, indices: mesh.indices });
      const centre: [number, number, number] = [0, 0, 0];
      for (let i: number = 0; i < positions.length; ++i) centre[i % 3]! += positions[i]! / count;
      const share: number = shrinkGarmentBody({
        mesh, xyz: positions, from: 0, centre, cloth: start, indices: domain.indices,
        margin: clearance + GARMENT_ACTIVATION,
      });
      if (!(share > 0))
        errors.push(placementError("solids[" + name + "]", share, "a body whose centre is clear of the fitted cloth"));
      for (let i: number = 0; i < positions.length; ++i)
        positions[i] = centre[i % 3]! + share * (positions[i]! - centre[i % 3]!);
    }
    surfaces.push({ positions, indices: mesh.indices, clearance });
    from += count;
  }
  return errors.length ? { success: false, value: null, errors } : { success: true, value: { surfaces, bodies: spans, at } };
}

function set(xyz: Float64Array, vertex: number, { x, y, z }: IAutoMovieVector3): void {
  xyz[3 * vertex] = x;
  xyz[3 * vertex + 1] = y;
  xyz[3 * vertex + 2] = z;
}

function still(mesh: IGarmentBodyMesh): ISurface["write"] {
  return (_frames, _step, xyz, at) => {
    for (const [k, point] of mesh.points.entries()) set(xyz, at + k, point);
  };
}

/** Draw a plane as far as the wearer goes, or return null when the cloth starts below it. */
function spread(
  normal: IAutoMovieVector3,
  offset: number,
  start: Float64Array,
  worn: Motion.IWorn,
): IGarmentBodyMesh | null {
  const up: IAutoMovieVector3 = V.normalize(normal);
  const turn: IAutoMovieQuaternion = Rotations.shortestArcBetween({ x: 0, y: 1, z: 0 }, up);
  const low: IAutoMovieVector3 = { x: Infinity, y: Infinity, z: Infinity };
  const high: IAutoMovieVector3 = { x: -Infinity, y: -Infinity, z: -Infinity };
  const widen = (box: { low: IAutoMovieVector3; high: IAutoMovieVector3 }, p: IAutoMovieVector3): void => {
    for (const axis of ["x", "y", "z"] as const) {
      box.low[axis] = Math.min(box.low[axis], p[axis]);
      box.high[axis] = Math.max(box.high[axis], p[axis]);
    }
  };
  const cloth = { low: { ...low }, high: { ...high } };
  for (let i: number = 0; i < start.length; i += 3) {
    const p: IAutoMovieVector3 = { x: start[i]!, y: start[i + 1]!, z: start[i + 2]! };
    if (!(V.dot(up, p) - offset > worn.fabric.thickness / 2)) return null;
    widen(cloth, p);
  }
  const reach = { low: { ...cloth.low }, high: { ...cloth.high } };
  for (const frames of [...worn.approach, ...worn.frames])
    for (const { position } of frames) widen(reach, position);
  const middle: IAutoMovieVector3 = V.scale(V.add(reach.low, reach.high), 0.5);
  const centre: IAutoMovieVector3 = V.addScaled(middle, up, offset - V.dot(up, middle));
  // No part of the cloth gets farther from the body than the cloth is long.
  const half: number = V.distance(reach.low, reach.high) / 2 + V.distance(cloth.low, cloth.high);
  const corner = (x: number, z: number): IAutoMovieVector3 => V.add(centre, Q.rotateVector(turn, { x, y: 0, z }));
  return {
    points: [corner(-half, -half), corner(-half, half), corner(half, half), corner(half, -half)],
    indices: [0, 1, 2, 0, 2, 3],
  };
}

/** Draw another performer's capsule between the two places that each sample gives it. */
function follow(
  id: string,
  boundaries: readonly IAutoMovieSoftBodyBoundarySample[],
  spacing: number,
  clearance: number,
): ISurface {
  const rows = boundaries.map(({ capsules }) => capsules.find((row) => row.id === id)!);
  const { from, to, radius } = rows[0]!;
  const halfLength: number = V.distance(from, to) / 2;
  const mesh: IGarmentBodyMesh = meshGarmentBody({
    id, material: "", kind: "capsule", radius, halfLength,
    transform: { position: { x: 0, y: 0, z: 0 }, rotation: Q.identity() },
  }, spacing);
  // The turn goes on from the last one, so the capsule does not spin about its axis.
  let axis: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };
  let turn: IAutoMovieQuaternion = Q.identity();
  const turns: IAutoMovieQuaternion[] = rows.map((row) => {
    const next: IAutoMovieVector3 = V.subtract(row.to, row.from);
    turn = Q.normalize(Q.multiply(Rotations.shortestArcBetween(axis, next), turn));
    axis = next;
    return turn;
  });
  return { name: id, mesh, clearance, solid: true, write: (_frames, step, xyz, at) => {
    const row = rows[step]!;
    for (const [k, { x, y, z }] of mesh.points.entries()) {
      const end: IAutoMovieVector3 = y < 0 ? row.from : row.to;
      const local: IAutoMovieVector3 = { x, y: y < 0 ? y + halfLength : y - halfLength, z };
      set(xyz, at + k, V.add(end, Q.rotateVector(turns[step]!, local)));
    }
  } };
}
