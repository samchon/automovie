import type {
  IAutoMovieMotionHumanFrame,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * Prepare a local segment under one fixed heading.
 *
 *   Each actual interpolated point is then transformed without allocating its
 *   local vector.
 *
 * @param frame The copied default world-metre origin and heading in degrees.
 * @param from The copied local left/up/forward starting point, metres.
 * @param to The copied local endpoint, metres.
 * @returns A fresh world point for a ratio, optional current world origin and
 *   optional added local height in metres. Ratios extrapolate outside [0,1];
 *   absent height performs no extra addition.
 */
export function prepareHumanFrameLerp(
  frame: IAutoMovieMotionHumanFrame,
  from: IAutoMovieVector3,
  to: IAutoMovieVector3,
): (
  ratio: number,
  origin?: IAutoMovieVector3,
  liftY?: number,
) => IAutoMovieVector3 {
  const origin: IAutoMovieVector3 = {
    x: frame.origin.x,
    y: frame.origin.y,
    z: frame.origin.z,
  };
  const radians: number = (frame.yaw * Math.PI) / 180;
  const cosine: number = Math.cos(radians);
  const sine: number = Math.sin(radians);
  const ax: number = from.x;
  const ay: number = from.y;
  const az: number = from.z;
  const dx: number = to.x - ax;
  const dy: number = to.y - ay;
  const dz: number = to.z - az;
  return (
    ratio: number,
    at: IAutoMovieVector3 = origin,
    liftY?: number,
  ): IAutoMovieVector3 => {
    const x: number = ax + dx * ratio;
    const y: number = ay + dy * ratio;
    const z: number = az + dz * ratio;
    const raised: number = liftY === undefined ? y : y + liftY;
    return {
      x: at.x + x * cosine + z * sine,
      y: at.y + raised,
      z: at.z - x * sine + z * cosine,
    };
  };
}
