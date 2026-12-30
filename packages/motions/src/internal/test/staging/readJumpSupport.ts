import {
  AutoMovieGeometryCubicPieceOperations as Cubic,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type { AutoMovieCompilerSide, IAutoMovieQuaternion, IAutoMovieStagedCurve, IAutoMovieVector3 } from "@automovie/interface";

import type { IPlayedActs } from "./IPlayedActs";
import { STAGE_GRAVITY } from "./STAGE_GRAVITY";

/** Necessary load margins of the four point feet of placeWalker, about the middle of the rectangle. */
export function jumpMargins(
  centre: IAutoMovieVector3,
  force: IAutoMovieVector3,
  torque: IAutoMovieVector3,
  friction: number,
) {
  const moment = V.add(torque, V.cross(centre, force));
  // Avoid a centre-of-pressure division at takeoff, when the feet unload.
  return {
    lift: force.y,
    shear: friction * force.y - Math.hypot(force.x, force.z),
    across: 0.1 * force.y - Math.abs(moment.z),
    along: 0.25 * force.y - Math.abs(moment.x),
    yaw: Math.hypot(0.1, 0.25) * friction * force.y - Math.abs(moment.y),
  };
}

/** The two derivatives of the displayed quaternion, before normalization, in seconds. */
function turning(curve: IAutoMovieStagedCurve, second: number, side: AutoMovieCompilerSide) {
  const { coefficients, times } = curve;
  const { piece, seconds, outside } = Cubic.locateCurvePiece(times, second, side);
  const read = (evaluate: typeof Cubic.cubicValue): IAutoMovieQuaternion => {
    const at = (i: number) => evaluate(coefficients, 16 * piece + 4 * i, seconds);
    return { x: at(0), y: at(1), z: at(2), w: at(3) };
  };
  const q = read(Cubic.cubicValue);
  const zero = { x: 0, y: 0, z: 0 };
  if (outside) return { omega: zero, alpha: zero };
  const rate = read(Cubic.cubicRate);
  const norm = Q.dot(q, q);
  // Twice the vector part of d * conjugate(q) divided by |q|².
  const turn = (d: IAutoMovieQuaternion) => V.scale(
    V.subtract(V.subtract(V.scale(d, q.w), V.scale(q, d.w)), V.cross(d, q)), 2 / norm,
  );
  const omega = turn(rate);
  const alpha = V.subtract(turn(read(Cubic.cubicAcceleration)), V.scale(omega, 2 * Q.dot(rate, q) / norm));
  return { omega, alpha };
}

/** A constant translation changes neither linear nor angular derivatives. */
function stationary(curve: IAutoMovieStagedCurve): boolean {
  const { width, coefficients, terminal } = curve;
  if (curve.repeats) return false;
  for (const [i, value] of coefficients.entries())
    if (value !== (i % 4 === 0 ? coefficients[i % (4 * width)] : 0)) return false;
  return terminal === undefined || terminal.every((value, i) => value === coefficients[4 * i]);
}

/** The walker has massless legs and its trunk centre at the root. Read the published side in world axes. */
export function readJumpSupport(
  played: Required<IPlayedActs>, id: string, x: number, second: number, side: AutoMovieCompilerSide,
) {
  const { bodies, curves } = played.motion;
  const body = bodies.find((b) => b.id === id)!;
  const root = body.placements.find(({ interval: { start, end } }) =>
    side === "left" ? start < second && second <= end : start <= second && second < end);
  if (!root) return null;
  if (root.type === "held") {
    // In the grounded variant the foot contact places the walker relative to
    // the fixed, level box. Do not treat a moving or rotated holder as world.
    const ground = bodies[root.body];
    if (ground?.id !== "ground" || root.link !== 0) return null;
    const base = ground.placements.find(({ interval: { start, end } }) =>
      side === "left" ? start < second && second <= end : start <= second && second < end);
    if (base?.type !== "free" || !stationary(curves[base.place]!) || !stationary(curves[base.attitude]!)) return null;
    const { rotation } = played.frame(ground.id, null, second, side);
    if (rotation.x !== 0 || rotation.y !== 0 || rotation.z !== 0 || Math.abs(rotation.w) !== 1) return null;
  }
  const place = curves[root.place]!, attitude = curves[root.attitude]!;
  if (place.repeats || attitude.repeats) return null;
  const { piece, seconds, outside } = Cubic.locateCurvePiece(place.times, second, side);
  const acceleration = (axis: number) => outside ? 0 :
    Cubic.cubicAcceleration(place.coefficients, 12 * piece + 4 * axis, seconds);
  const { position, rotation } = played.frame(id, null, second, side);
  const { omega, alpha } = turning(attitude, second, side);
  const trunk = body.rig.rig.links.find((link) => link.id === "trunk")!.mass!;
  const force = V.scale({ x: acceleration(0), y: acceleration(1) + STAGE_GRAVITY, z: acceleration(2) }, trunk.mass);
  const inertia = (v: IAutoMovieVector3) => {
    const local = Q.rotateVector(Q.inverse(rotation), v);
    const { moments } = trunk;
    return Q.rotateVector(rotation, { x: local.x * moments.x, y: local.y * moments.y, z: local.z * moments.z });
  };
  const torque = V.add(inertia(alpha), V.cross(omega, inertia(omega)));
  // The rubber point stands on wood in the grounded case. Only rubber has a material in the world case.
  const friction = bodies.some((b) => b.id === "ground") ? (1 + 0.6) / 2 : 1;
  const margins = jumpMargins({ ...position, x: position.x - x }, force, torque, friction);
  return { id, second, side, position, force, torque, margins, friction };
}
