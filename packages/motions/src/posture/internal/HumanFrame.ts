import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanFrame,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

/*
 * A local point in world metres.
 * Parameter frame: The frame.
 * Parameter local: `x` left, `y` up, `z` forward, metres.
 * Returns: The world point.
 */
export function humanFramePoint(
  frame: IAutoMovieMotionHumanFrame,
  local: IAutoMovieVector3,
): IAutoMovieVector3 {
  const r: number = (frame.yaw * Math.PI) / 180;
  const c: number = Math.cos(r);
  const s: number = Math.sin(r);
  return world(frame.origin, c, s, local);
}

/*
 * A world point in the frame's local coordinates.
 * Parameter frame: The frame.
 * Parameter world: The world point.
 * Returns: `x` left, `y` up, `z` forward, metres.
 */
export function humanFrameLocal(
  frame: IAutoMovieMotionHumanFrame,
  world: IAutoMovieVector3,
): IAutoMovieVector3 {
  const r: number = (frame.yaw * Math.PI) / 180;
  const c: number = Math.cos(r);
  const s: number = Math.sin(r);
  return relative(frame.origin, c, s, world);
}

/*
 * Snapshot a fixed floor frame for repeated conversions. Later mutations of
 * the source origin or yaw do not change this prepared transform.
 * Parameter frame: The frame whose current scalar origin and heading are copied.
 * Returns: Bound forward, inverse and origin-free direction conversions, each
 * returning a fresh vector; point may explicitly supply another origin
 * under the same fixed heading.
 */
export function humanFramePrepare(frame: IAutoMovieMotionHumanFrame): IHumanFramePrepared {
  const origin: IAutoMovieVector3 = {
    x: frame.origin.x,
    y: frame.origin.y,
    z: frame.origin.z,
  };
  const radians: number = (frame.yaw * Math.PI) / 180;
  const cosine: number = Math.cos(radians);
  const sine: number = Math.sin(radians);
  return {
    point: (
      local: IAutoMovieVector3,
      at: IAutoMovieVector3 = origin,
    ): IAutoMovieVector3 => world(at, cosine, sine, local),
    local: (point: IAutoMovieVector3): IAutoMovieVector3 =>
      relative(origin, cosine, sine, point),
    direction: (local: IAutoMovieVector3): IAutoMovieVector3 =>
      world(ZERO, cosine, sine, local),
  };
}

/*
 * Coordinate readers bound to one copied horizontal frame.
 */
export interface IHumanFramePrepared {
  /*
   * Local left/up/forward metres to a fresh world point; an explicit
   * world-metre origin replaces only the copied default translation.
   */
  point(
    local: IAutoMovieVector3,
    origin?: IAutoMovieVector3,
  ): IAutoMovieVector3;

  /*
   * World point to fresh local left/up/forward metres in the copied default
   * frame.
   */
  local(world: IAutoMovieVector3): IAutoMovieVector3;

  /*
   * Local vector to its fresh world direction, without applying the origin.
   */
  direction(local: IAutoMovieVector3): IAutoMovieVector3;
}

/*
 * The rotation of a heading about +Y.
 * Parameter yaw: Degrees.
 * Returns: The rotation.
 */
export function humanFrameTurn(yaw: number): IAutoMovieQuaternion {
  return TURN(yaw);
}

/*
 * Private unchanged +Y axis; its original magnitude is prepared on the first
 * turn.
 */
const TURN: (yaw: number) => IAutoMovieQuaternion = AutoMovieEngineQuaternion.prepareAxisAngle(
  {
    x: 0,
    y: 1,
    z: 0,
  },
);

/*
 * Apply the original forward expression with a supplied origin and yaw
 * coefficients.
 */
function world(
  origin: IAutoMovieVector3,
  cosine: number,
  sine: number,
  local: IAutoMovieVector3,
): IAutoMovieVector3 {
  return {
    x: origin.x + local.x * cosine + local.z * sine,
    y: origin.y + local.y,
    z: origin.z - local.x * sine + local.z * cosine,
  };
}

/*
 * Apply the original inverse expression with a supplied origin and yaw
 * coefficients.
 */
function relative(
  origin: IAutoMovieVector3,
  cosine: number,
  sine: number,
  world: IAutoMovieVector3,
): IAutoMovieVector3 {
  const dx: number = world.x - origin.x;
  const dz: number = world.z - origin.z;
  return {
    x: dx * cosine - dz * sine,
    y: world.y - origin.y,
    z: dx * sine + dz * cosine,
  };
}

/*
 * Zero origin preserves the standalone direction transform's exact arithmetic.
 */
const ZERO: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
