import type * as THREE from "three";

import type { ITriangleConnectivity } from "./ITriangleConnectivity";

/** The triangles between two places of an index buffer, with what they were read from. */
export interface ITriangleReading {
  /** The index buffer, or `null` for consecutive vertices. */
  readonly index: THREE.BufferAttribute | null;

  /** The numbers of the buffer. A buffer can be given others. */
  readonly array: ArrayLike<number> | undefined;

  /** How often the buffer had been marked as changed. */
  readonly version: number | undefined;

  /** First place that was read. */
  readonly start: number;

  /** The place after the last one. */
  readonly end: number;

  /** What was read. */
  readonly connectivity: ITriangleConnectivity;
}
