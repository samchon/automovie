import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import type { IHumanMountedFrameReader } from "./IHumanMountedFrameReader";
import { HUMAN_MOUNTED_STRIDE_SAMPLES } from "./HUMAN_MOUNTED_STRIDE_SAMPLES";

/**
 * A point given in the carrier frame, carried by the carrier's frame averaged
 * over one stride centred on a film second.
 * Parameter carrier: The carrier frame reader.
 * Parameter stride: The stride, seconds.
 * Returns: A reader of a second and the point in the carrier frame, giving
 * the averaged world point, metres.
 */
export function prepareHumanMountedStrideLevel(
  carrier: IHumanMountedFrameReader,
  stride: number,
): (t: number, point: IAutoMovieVector3) => IAutoMovieVector3 {
  const offsets: number[] = [];
  for (let k: number = 0; k < HUMAN_MOUNTED_STRIDE_SAMPLES; ++k)
    offsets.push(((k + 0.5) / HUMAN_MOUNTED_STRIDE_SAMPLES - 0.5) * stride);
  return (t: number, point: IAutoMovieVector3): IAutoMovieVector3 => {
    let sum: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
    for (const offset of offsets) {
      const at: IAutoMovieRigidTransform = carrier(t + offset);
      sum = AutoMovieEngineVector3.add(
        sum,
        AutoMovieEngineVector3.add(at.position, AutoMovieEngineQuaternion.rotateVector(at.rotation, point)),
      );
    }
    return AutoMovieEngineVector3.scale(sum, 1 / HUMAN_MOUNTED_STRIDE_SAMPLES);
  };
}
