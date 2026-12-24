import {
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometryRotationOperations as Rotations,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  IAutoMovieRigidTransform as Frame,
  IAutoMovieConstraintError,
  IAutoMovieMotionIndexedCloth,
  IAutoMovieQuaternion,
  IAutoMovieResult,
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
import { partGarmentSkin } from "./partGarmentSkin";

/**
 * Seconds between two poses whose parts are led apart. Those between go evenly from one
 * to the next. An estimate: a hand that swings at 1 m/s goes 17 mm, about as far as it is led.
 */
const STRIDE: number = 1 / 60;

/**
 * Gather what a worn cloth can touch, as surfaces whose vertices move in one array.
 *
 * The wearer takes part with the skin that the garment was fitted on, in every pose as
 * it is drawn there, except where two of its parts leave the cloth no room. Contact
 * keeps the cloth on its side of a surface, so it has to begin outside, as a fitted
 * garment does on its skin and on a garment underneath.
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
  /** The convex bodies among the vertices of `at`. */
  bodies: IGarmentBodySpan[];
  /** Vertices of all surfaces, and past them those of the bodies that only the air meets, for the wearer's frames and a boundary step, or an approach pose. */
  at: (
    frames: readonly Frame[],
    step: number,
    approach?: number,
  ) => Float64Array;
}, IAutoMovieConstraintError, null> {
  const errors: IAutoMovieConstraintError[] = [];
  const first: readonly Frame[] = worn.approach[0]!;
  const half: number = worn.fabric.thickness / 2;
  const list: ISurface[] = [];

  // A bare limb reaches the cloth as well: a hand rests on a knee, a chest leans on both.
  const { skin } = worn;
  const solids: ISurface[] = worn.solids.flatMap(({ id, shapes }, i) =>
    shapes.map((shape): ISurface => {
      const mesh: IGarmentBodyMesh = meshGarmentBody(shape, spacing);
      return {
        name: id,
        mesh,
        clearance: worn.clearance,
        solid: true,
        bare: !!skin,
        write: (frames, _step, xyz, at) => {
          const place = Rigid.preparePoint(frames[i]!);
          for (const [k, point] of mesh.points.entries())
            set(xyz, at + k, place(point));
        },
      };
    }),
  );
  // A coarser skin takes its own deviation from the room that the fit left.
  const close: number = skin
    ? Math.max(0, worn.clearance - skin.deviation)
    : worn.clearance;
  // Two layers fit between two places when no contact pushes: not on either side, nor between the layers.
  const room: number = 2 * close +
    worn.fabric.thickness +
    3 * GARMENT_ACTIVATION;
  const part = skin &&
    partGarmentSkin(skin.indices, skin.approach[0]!, start, spacing, room);
  const stride: number = Math.max(
    1,
    Math.floor(STRIDE / domain.solver.fixedStepDuration),
  );
  const ways: Map<number, Float64Array> = new Map();
  /** How far the wearer's parts are led from one of the boundary samples. */
  const lead = (step: number): Float64Array => {
    const known: Float64Array | undefined = ways.get(step);
    if (known) return known;
    const way: Float64Array = part!(skin!.frames[step]!);
    ways.set(step, way);
    return way;
  };
  if (skin) list.push({
    name: worn.wearer, clearance: close, solid: false,
    mesh: { indices: skin.indices, points: unpack(skin.approach[0]!) },
    write: (_frames, step, xyz, at, approach) => {
      const pose: Float64Array = approach === undefined ? skin.frames[step]! : skin.approach[approach]!;
      const first: number = step - step % stride;
      const next: number = Math.min(first + stride, skin.frames.length - 1);
      const before: Float64Array = approach === undefined ? lead(first) : part!(pose);
      const after: Float64Array = approach === undefined && step > first ? lead(next) : before;
      const ratio: number = step > first ? (step - first) / (next - first) : 0;
      for (let k: number = 0; k < pose.length; ++k)
        xyz[3 * at + k] = pose[k]! + before[k]! + ratio * (after[k]! - before[k]!);
    },
  });
  else list.push(...solids);

  for (const { id, indices, thickness, start: positions, history } of below)
    list.push({
      name: id, clearance: half + thickness / 2, solid: false, start: positions,
      mesh: { indices, points: unpack(positions) },
      write: (_frames, step, xyz, at, approach) => {
        xyz.set(approach === undefined ? history.frames[step]! : history.approach[approach]!, 3 * at);
      },
    });

  for (const one of domain.colliders) {
    if (one.kind === "plane") {
      const mesh: IGarmentBodyMesh | null = spread(
        one.normal,
        one.offset,
        start,
        worn,
      );
      if (mesh)
        list.push({ name: one.id, mesh, clearance: half, solid: false, write: still(mesh) });
      else errors.push(placementError("colliders[" + one.id + "]", one.offset, "a plane below the fitted cloth"));
    } else if (one.kind === "body-capsule") {
      if (one.actor !== worn.wearer)
        list.push(follow(one.id, boundaries, spacing, half));
    } else {
      const base = { id: one.id, material: "" };
      const mesh: IGarmentBodyMesh = meshGarmentBody(
        one.kind === "box"
          ? {
              ...base,
              kind: "box",
              halfExtents: V.scale(V.subtract(one.max, one.min), 0.5),
              transform: {
                position: V.scale(V.add(one.min, one.max), 0.5),
                rotation: Q.identity(),
              },
            }
          : {
              ...base,
              kind: "sphere",
              radius: one.radius,
              transform: { position: one.center, rotation: Q.identity() },
            },
        spacing,
      );
      list.push({
        name: one.id,
        mesh,
        clearance: half,
        solid: true,
        write: still(mesh),
      });
    }
  }
  if (errors.length) return { success: false, value: null, errors };
  // Past every surface that meets the cloth.
  if (skin && worn.aerodynamics) list.push(...solids);

  const size: number = list.reduce(
    (sum, { mesh }) => sum + mesh.points.length,
    0,
  );
  function at(
    frames: readonly Frame[],
    step: number,
    approach?: number,
  ): Float64Array {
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
  for (const { mesh, clearance, solid, bare, start: own } of list) {
    const count: number = mesh.points.length;
    if (solid) spans.push({ from, count, indices: mesh.indices });
    if (!bare) surfaces.push({
      positions: own ? Float64Array.from(own) : full.slice(3 * from, 3 * (from + count)), indices: mesh.indices, clearance,
    });
    from += count;
  }
  return { success: true, value: { surfaces, bodies: spans, at } };
}

/** A surface beside the cloth and where its vertices stand. */
interface ISurface {
  readonly name: string;
  readonly mesh: IGarmentBodyMesh;
  readonly clearance: number;
  /** Whether it encloses a convex volume. */
  readonly solid: boolean;
  /** Whether only the air meets it, since another surface bears the cloth there. */
  readonly bare?: boolean;
  /** Where it begins, for a surface that does not begin beside the first frames. */
  readonly start?: readonly number[];
  /**
   * Write its vertices for one set of the wearer's frames and one boundary sample, or
   * for an approach pose.
   */
  readonly write: (
    frames: readonly Frame[],
    step: number,
    xyz: Float64Array,
    at: number,
    approach?: number,
  ) => void;
}

function unpack(xyz: ArrayLike<number>): IAutoMovieVector3[] {
  return Array.from({ length: xyz.length / 3 }, (_, k) => ({
    x: xyz[3 * k]!,
    y: xyz[3 * k + 1]!,
    z: xyz[3 * k + 2]!,
  }));
}

function set(
  xyz: Float64Array,
  vertex: number,
  { x, y, z }: IAutoMovieVector3,
): void {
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
  const turn: IAutoMovieQuaternion = Rotations.shortestArcBetween(
    { x: 0, y: 1, z: 0 },
    up,
  );
  const low: IAutoMovieVector3 = { x: Infinity, y: Infinity, z: Infinity };
  const high: IAutoMovieVector3 = { x: -Infinity, y: -Infinity, z: -Infinity };
  const widen = (
    box: { low: IAutoMovieVector3; high: IAutoMovieVector3 },
    p: IAutoMovieVector3,
  ): void => {
    for (const axis of ["x", "y", "z"] as const) {
      box.low[axis] = Math.min(box.low[axis], p[axis]);
      box.high[axis] = Math.max(box.high[axis], p[axis]);
    }
  };
  const cloth = { low: { ...low }, high: { ...high } };
  for (let i: number = 0; i < start.length; i += 3) {
    const p: IAutoMovieVector3 = {
      x: start[i]!,
      y: start[i + 1]!,
      z: start[i + 2]!,
    };
    if (!(V.dot(up, p) - offset > worn.fabric.thickness / 2)) return null;
    widen(cloth, p);
  }
  const reach = { low: { ...cloth.low }, high: { ...cloth.high } };
  for (const frames of [...worn.approach, ...worn.frames])
    for (const { position } of frames) widen(reach, position);
  const middle: IAutoMovieVector3 = V.scale(V.add(reach.low, reach.high), 0.5);
  const centre: IAutoMovieVector3 = V.addScaled(
    middle,
    up,
    offset - V.dot(up, middle),
  );
  // No part of the cloth gets farther from the body than the cloth is long.
  const half: number = V.distance(reach.low, reach.high) / 2 +
    V.distance(cloth.low, cloth.high);
  const corner = (x: number, z: number): IAutoMovieVector3 => V.add(
    centre,
    Q.rotateVector(turn, { x, y: 0, z }),
  );
  return {
    points: [
      corner(-half, -half),
      corner(-half, half),
      corner(half, half),
      corner(half, -half),
    ],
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
  const rows = boundaries.map(
    ({ capsules }) => capsules.find((row) => row.id === id)!,
  );
  const { from, to, radius } = rows[0]!;
  const halfLength: number = V.distance(from, to) / 2;
  const mesh: IGarmentBodyMesh = meshGarmentBody(
    {
      id,
      material: "",
      kind: "capsule",
      radius,
      halfLength,
      transform: { position: { x: 0, y: 0, z: 0 }, rotation: Q.identity() },
    },
    spacing,
  );
  // The turn goes on from the last one, so the capsule does not spin about its axis.
  let axis: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };
  let turn: IAutoMovieQuaternion = Q.identity();
  const turns: IAutoMovieQuaternion[] = rows.map((row) => {
    const next: IAutoMovieVector3 = V.subtract(row.to, row.from);
    turn = Q.normalize(Q.multiply(Rotations.shortestArcBetween(axis, next), turn));
    axis = next;
    return turn;
  });
  return {
    name: id,
    mesh,
    clearance,
    solid: true,
    write: (_frames, step, xyz, at) => {
      const row = rows[step]!;
      for (const [k, { x, y, z }] of mesh.points.entries()) {
        const end: IAutoMovieVector3 = y < 0 ? row.from : row.to;
        const local: IAutoMovieVector3 = {
          x,
          y: y < 0 ? y + halfLength : y - halfLength,
          z,
        };
        set(xyz, at + k, V.add(end, Q.rotateVector(turns[step]!, local)));
      }
    },
  };
}
