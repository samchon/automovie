import type { ILooseLaw } from "./ILooseLaw";

/** Read the frame of the surface of a fluid near a place: the one that carries it, or the plane of its waves there. */
export function readSurface(
  wave: ILooseLaw["wave"],
  frame: Float64Array,
  second: number,
  place: readonly number[],
): Float64Array {
  if (!wave) return frame;
  const near: Float64Array = frame.slice();
  wave(second, place, near);
  return near;
}
