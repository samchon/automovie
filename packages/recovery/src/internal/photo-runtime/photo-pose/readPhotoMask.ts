import type { Pose } from "@tensorflow-models/pose-detection";
import { slice, tidy, type Tensor, type Tensor3D } from "@tensorflow/tfjs-core";

import type { IPhotoSilhouette } from "../../../photo/runtime/structures/IPhotoSilhouette";

/**
 * Read BlazePose's foreground probabilities off its mask tensor.
 *
 * BlazePose packs the probability p of each working pixel as RGBA
 * (p, 0, 0, p); the first channel is kept. The values are copied into a
 * buffer of their own, so the page can take it by transfer, and the mask
 * tensor is disposed.
 *
 * @param segmentation BlazePose's segmentation of one pose.
 * @param width The photo's width after orientation, pixels.
 * @param height The photo's height after orientation, pixels.
 * @returns The probabilities over the working image.
 */
export async function readPhotoMask(
  segmentation: NonNullable<Pose["segmentation"]>,
  width: number,
  height: number,
): Promise<IPhotoSilhouette> {
  const mask: Tensor3D = await segmentation.mask.toTensor();
  const rows: number = mask.shape[0];
  const columns: number = mask.shape[1];
  const channel: Tensor = tidy((): Tensor =>
    slice(mask, [0, 0, 0], [-1, -1, 1]),
  );
  try {
    const values: Float32Array = await channel.data<"float32">();
    return {
      width: columns,
      height: rows,
      scaleX: width / columns,
      scaleY: height / rows,
      probabilities: new Float32Array(values),
    };
  } finally {
    channel.dispose();
    mask.dispose();
  }
}
