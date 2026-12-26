import type { IClearanceGround } from "./IClearanceGround";

/** Metres by which a world point stands straight out of the whole plane of a flat ground, negative below it. */
export function heightOverGround(
  { height, slopeX, slopeZ, steep }: IClearanceGround,
  x: number,
  y: number,
  z: number,
): number {
  return (y - (height + slopeX * x + slopeZ * z)) / steep;
}
