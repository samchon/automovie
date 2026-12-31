import {
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryRigidTransform,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type { IAutoMovieRigidTransform, IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";

/**
 * Follow one uninterrupted plant in the axes of its support. A patch can twist
 * about a stationary origin or rock through the plane without sliding its pivot.
 * All extrema are over the supplied sided reads, not the intervening curve.
 */
export function measureWalkPatch(
  outline: readonly { x: number; z: number }[],
  samples: readonly IReading[],
) {
  assert(outline.length && samples.length);
  const points = outline.map(({ x, z }) => ({ x, y: 0, z }));
  const track = samples.map(({ second, side, foot, support }) => {
    const frame = AutoMovieGeometryRigidTransform.prepareRelative(support.frame)(foot.frame);
    const forward = AutoMovieGeometryQuaternion.rotateVector(frame.rotation, { x: 0, y: 0, z: 1 });
    const yaw = Math.atan2(forward.x, forward.z) * 180 / Math.PI;
    const place = AutoMovieGeometryRigidTransform.preparePoint(frame);
    const world = AutoMovieGeometryRigidTransform.preparePoint(foot.frame);
    const velocity = (p: IAutoMovieVector3) => AutoMovieGeometryQuaternion.rotateVector(
      AutoMovieGeometryQuaternion.inverse(support.frame.rotation),
      AutoMovieGeometryVector3.subtract(foot.velocity(p), support.velocity(p)),
    );
    const corners = points.map(place);
    const low = Math.min(...corners.map((p) => p.y));
    const high = Math.max(...corners.map((p) => p.y));
    // Do not splice the tracks of successive low corners into a material path.
    const bearing = corners.flatMap((point, index) => point.y <= low + 1e-12
      ? [{ index, velocity: velocity(world(points[index]!)) }] : []);
    const speed = Math.max(...bearing.map(({ velocity: v }) => Math.hypot(v.x, v.z)));
    return { second, side, frame, yaw, corners, low, high, bearing, speed, pivot: velocity(foot.frame.position) };
  });
  let travel = 0;
  let origin = 0;
  let turn = 0;
  let slip = -1;
  let first = track[0]!;
  let last = first;
  let originPair = [first, first];
  let yawPair = [first, first];
  let corner = 0;
  const distances = points.map(() => 0);
  for (const [i, to] of track.entries()) {
    const previous = track[Math.max(0, i - 1)]!;
    assert(previous.second <= to.second);
    travel += AutoMovieGeometryVector3.horizontalDistance(previous.frame.position, to.frame.position);
    for (const [j, p] of to.corners.entries())
      distances[j] = distances[j]! + AutoMovieGeometryVector3.horizontalDistance(previous.corners[j]!, p);
    for (let k = 0; k <= i; ++k) {
      const from = track[k]!;
      const drift = AutoMovieGeometryVector3.horizontalDistance(from.frame.position, to.frame.position);
      const angle = Math.abs(delta(from.yaw, to.yaw));
      if (drift > origin) {
        origin = drift;
        originPair = [from, to];
      }
      if (angle > turn) {
        turn = angle;
        yawPair = [from, to];
      }
      for (let j = 0; j < points.length; ++j) {
        const distance = AutoMovieGeometryVector3.horizontalDistance(from.corners[j]!, to.corners[j]!);
        if (distance > slip) {
          slip = distance;
          first = from;
          last = to;
          corner = j;
        }
      }
    }
  }
  const displacement = AutoMovieGeometryVector3.subtract(last.corners[corner]!, first.corners[corner]!);
  const translation = AutoMovieGeometryVector3.subtract(last.frame.position, first.frame.position);
  const rotated = (frame: IAutoMovieRigidTransform) => AutoMovieGeometryQuaternion.rotateVector(frame.rotation, points[corner]!);
  const rotation = AutoMovieGeometryVector3.subtract(rotated(last.frame), rotated(first.frame));
  const residual = AutoMovieGeometryVector3.distance(displacement, AutoMovieGeometryVector3.add(translation, rotation));
  assert(residual < 1e-9);
  const deepest = track.reduce((a, b) => a.low <= b.low ? a : b);
  const fastest = track.reduce((a, b) => a.speed >= b.speed ? a : b);
  return {
    reads: track.length, origin, originPair, travel, turn, yawPair, slip, distances,
    lowest: deepest.low, highest: Math.max(...track.map((row) => row.high)), deepest, fastest,
    witness: { first, last, corner, translation, rotation, displacement, residual, yaw: delta(first.yaw, last.yaw) },
  };
}

function delta(from: number, to: number): number {
  return (to - from + 540) % 360 - 180;
}

interface IReading {
  readonly second: number;
  readonly side: "left" | "right";
  readonly foot: ISite;
  readonly support: ISite;
}

interface ISite {
  readonly frame: IAutoMovieRigidTransform;
  /** World velocity of the material currently passing through the world point. */
  readonly velocity: (point: IAutoMovieVector3) => IAutoMovieVector3;
}
