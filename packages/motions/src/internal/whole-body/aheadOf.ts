import { roundOf } from "./roundOf";

/** How much of the way from one place to another goes where a body faces: 1 ahead, 0 aside or on the spot and -1 back. */
export function aheadOf(from: aheadOf.IPlace, to: aheadOf.IPlace, facing: number): number {
  const [x, z] = [to.x - from.x, to.z - from.z];
  const far: number = Math.hypot(x, z);
  return far === 0 ? 0 : roundOf({ x, z }, -facing).z / far;
}
export namespace aheadOf {
  /** A place to the left and ahead. */
  export interface IPlace {
    readonly x: number;
    readonly z: number;
  }
}
