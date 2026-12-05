import * as THREE from "three";

/**
 * The buffers, versions and draw range a topology reading was taken from.
 */
export interface ITopologyInput {
  readonly positions: THREE.BufferAttribute | THREE.InterleavedBufferAttribute;
  readonly positionArray: ArrayLike<number>;
  readonly positionsVersion: number;
  readonly positionStride: number | undefined;
  readonly positionOffset: number | undefined;
  readonly positionCount: number;
  readonly positionItemSize: number;
  readonly positionNormalized: boolean;
  readonly index: THREE.BufferAttribute | null;
  readonly indexArray: ArrayLike<number> | undefined;
  readonly indexVersion: number | undefined;
  readonly indexCount: number | undefined;
  readonly indexItemSize: number | undefined;
  readonly indexNormalized: boolean | undefined;
  readonly start: number;
  readonly count: number;
}
