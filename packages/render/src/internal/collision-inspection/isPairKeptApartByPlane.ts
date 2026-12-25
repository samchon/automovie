import * as THREE from "three";

import type { CollisionSurfaceRead } from "./CollisionSurfaceRead";
import type { ICollisionPartSurface } from "./ICollisionPartSurface";
import type { IRigidSurfaceSnapshot } from "./IRigidSurfaceSnapshot";
import { readCollisionRoundingBound } from "./readCollisionRoundingBound";
import { readRigidTopologyCache } from "./readRigidTopologyCache";

/**
 * Prove that two parts which touch, such as a ball that lies on a floor, do not
 * sink into each other during a span by more than `slack` metres and the
 * rounding of their points.
 *
 * Along a fixed axis the gap between the parts is the least coordinate of the
 * one minus the largest of the other. When every point moves on a line, the
 * least of linear functions is concave and so is the negated largest, so the gap
 * is nowhere smaller than at the ends of the span. Turning bends the path of a
 * point away from its line by at most `r (1 - cos(angle / 2))`, which is
 * subtracted. The axes tried are those of the rigid parts and of the world.
 *
 * The surfaces must be readable at their ends. A live one must have been read
 * while the scene stood there.
 *
 * @returns True when one axis proves it; false when it stays unknown.
 * @reference S. Boyd and L. Vandenberghe, Convex Optimization, Cambridge
 *   University Press 2004, section 3.2.3: the pointwise minimum of concave
 *   functions is concave.
 */
export function isPairKeptApartByPlane(
  first: readonly [ICollisionPartSurface | undefined, ICollisionPartSurface | undefined],
  second: readonly [ICollisionPartSurface | undefined, ICollisionPartSurface | undefined],
  slack: number,
): boolean {
  const a: ISpanPart | null = readSpanPart(first);
  const b: ISpanPart | null = a === null ? null : readSpanPart(second);
  if (a === null || b === null) return false;
  const least: number = a.bend + b.bend - slack - a.error - b.error;
  for (const axis of [...a.axes, ...b.axes, ...WORLD_AXES]) {
    const a0: readonly [number, number] = a.extent(0, axis);
    const b0: readonly [number, number] = b.extent(0, axis);
    const over: boolean = a0[0] - b0[1] >= least;
    if (!over && b0[0] - a0[1] < least) continue;
    const a1: readonly [number, number] = a.extent(1, axis);
    const b1: readonly [number, number] = b.extent(1, axis);
    if ((over ? a1[0] - b1[1] : b1[0] - a1[1]) >= least) return true;
  }
  return false;
}

/** One part at the two ends of a span. */
interface ISpanPart {
  /** Extent of the part along an axis at one end: least and largest. */
  readonly extent: (
    end: 0 | 1,
    axis: THREE.Vector3,
  ) => readonly [number, number];

  /** Largest distance of a point's path from the line between its two places. */
  readonly bend: number;

  /** Rounding of the part's drawn points, in metres. */
  readonly error: number;

  /** Directions in which a plane may lie between the parts. */
  readonly axes: readonly THREE.Vector3[];
}

const WORLD_AXES: readonly THREE.Vector3[] = [
  new THREE.Vector3(1, 0, 0),
  new THREE.Vector3(0, 1, 0),
  new THREE.Vector3(0, 0, 1),
];

function readSpanPart(
  ends: readonly [ICollisionPartSurface | undefined, ICollisionPartSurface | undefined],
): ISpanPart | null {
  const [from, to] = ends;
  if (from === undefined || to === undefined) return null;
  if (from.owns !== undefined || to.owns !== undefined) return null;
  const rigid: ISpanPart | null = readRigidPart(
    from.rigidSnapshot,
    to.rigidSnapshot,
  );
  if (rigid !== null) return rigid;
  const start: CollisionSurfaceRead = from.read();
  const stop: CollisionSurfaceRead = to.read();
  if (!start.success || !stop.success) return null;
  const values = [start.surface.values, stop.surface.values] as const;
  if (values[0].length === 0 || values[0].length !== values[1].length)
    return null;
  return {
    extent: (end, axis) => measureExtent(values[end], axis),
    // The path between two poses of a deforming surface is read as straight,
    // as the exact test of its triangles reads it.
    bend: 0,
    error: Math.max(start.surface.error, stop.surface.error),
    axes: [],
  };
}

function readRigidPart(
  from: IRigidSurfaceSnapshot | undefined,
  to: IRigidSurfaceSnapshot | undefined,
): ISpanPart | null {
  if (
    from === undefined ||
    to === undefined ||
    from.topology !== to.topology ||
    from.topology.bounds.isEmpty()
  )
    return null;
  const values: readonly THREE.Vector3[] = readRigidTopologyCache(from.topology)
    .surface().values;
  const worlds: readonly [THREE.Matrix4, THREE.Matrix4] = [
    from.world,
    to.world,
  ];
  const u: readonly THREE.Vector3[] | null = readFrame(from.world);
  const v: readonly THREE.Vector3[] | null = readFrame(to.world);
  if (u === null || v === null) return null;
  // The trace of the relative rotation is `1 + 2 cos(angle)`.
  const trace: number = u[0]!.dot(v[0]!) + u[1]!.dot(v[1]!) + u[2]!.dot(v[2]!);
  const cos: number = Math.min(1, Math.max(-1, (trace - 1) / 2));
  const half: number = Math.sqrt((1 + cos) / 2);
  const size: THREE.Vector3 = from.topology.bounds.getSize(new THREE.Vector3());
  const scale: number = Math.max(
    from.world.getMaxScaleOnAxis(),
    to.world.getMaxScaleOnAxis(),
  );
  const local: THREE.Vector3 = new THREE.Vector3();
  return {
    extent: (end, axis) => {
      const e: readonly number[] = worlds[end].elements;
      local.set(
        e[0]! * axis.x + e[1]! * axis.y + e[2]! * axis.z,
        e[4]! * axis.x + e[5]! * axis.y + e[6]! * axis.z,
        e[8]! * axis.x + e[9]! * axis.y + e[10]! * axis.z,
      );
      const shift: number = e[12]! * axis.x + e[13]! * axis.y + e[14]! * axis.z;
      const [low, high] = measureExtent(values, local);
      return [low + shift, high + shift];
    },
    bend: (size.length() / 2) * scale * (1 - half),
    error: readCollisionRoundingBound([
      [from.topology.bounds, from.world],
      [from.topology.bounds, to.world],
    ]),
    axes: u,
  };
}

/** The unit columns of a transform, or null when it is flat along one. */
function readFrame(world: THREE.Matrix4): readonly THREE.Vector3[] | null {
  const frame: readonly THREE.Vector3[] = [0, 1, 2].map((column) =>
    new THREE.Vector3().setFromMatrixColumn(world, column),
  );
  for (const axis of frame) {
    const length: number = axis.length();
    if (length === 0) return null;
    axis.divideScalar(length);
  }
  return frame;
}

function measureExtent(
  values: readonly THREE.Vector3[],
  axis: THREE.Vector3,
): readonly [number, number] {
  let low: number = Infinity;
  let high: number = -Infinity;
  for (const value of values) {
    const at: number = value.dot(axis);
    if (at < low) low = at;
    if (at > high) high = at;
  }
  return [low, high];
}
