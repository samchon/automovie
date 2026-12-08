import type {
  IAutoMoviePathFrame,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * Interpolate the baked baseline between the two keyframes around `time`.
 * Facing blends through the unit tangent rather than the yaw angle, which
 * would wrap at a half turn.
 */
export function interpolatePathFrame(
  frames: readonly IAutoMoviePathFrame[],
  time: number,
): IAutoMoviePathFrame {
  let low: number = 0;
  let high: number = frames.length - 1;
  while (high - low > 1) {
    const middle: number = (low + high) >> 1;
    if (frames[middle]!.time <= time) low = middle;
    else high = middle;
  }
  const a: IAutoMoviePathFrame = frames[low]!;
  const b: IAutoMoviePathFrame = frames[high]!;
  // The reader admits only a time inside the bake, and the search keeps
  // a.time <= time <= b.time, so the ratio already lies in [0, 1].
  const span: number = b.time - a.time;
  const t: number = span > 0 ? (time - a.time) / span : 0;
  function mix(p: number, q: number): number {
    return p + (q - p) * t;
  }
  const x: number = mix(a.tangent.x, b.tangent.x);
  const z: number = mix(a.tangent.z, b.tangent.z);
  const length: number = Math.hypot(x, z);
  // Opposite tangents cancel only at a reversal; keep the earlier facing there.
  const tangent: IAutoMovieVector3 =
    length > 0 ? { x: x / length, y: 0, z: z / length } : { ...a.tangent };
  return {
    time,
    position: {
      x: mix(a.position.x, b.position.x),
      y: mix(a.position.y, b.position.y),
      z: mix(a.position.z, b.position.z),
    },
    yawDeg: (Math.atan2(tangent.x, tangent.z) * 180) / Math.PI,
    tangent,
  };
}
