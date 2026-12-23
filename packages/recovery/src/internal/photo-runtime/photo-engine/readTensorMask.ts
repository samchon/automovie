import type { Pose } from "@tensorflow-models/pose-detection";
import { slice, tidy, type Tensor, type Tensor3D } from "@tensorflow/tfjs-core";

import type { IPhotoEngineMask } from "../../../photo/runtime/structures/IPhotoEngineMask";

/**
 * Read the foreground probabilities off a packed mask tensor.
 *
 * The TensorFlow.js packages pack the probability p of each pixel as RGBA
 * (p, 0, 0, p); the first channel is kept. The values are copied into a
 * buffer of their own, so the page can take it by transfer, and the mask
 * tensor is disposed.
 *
 * @param packed The package's mask of one instance.
 * @returns The probabilities over the image that was read.
 */
export async function readTensorMask(
  packed: NonNullable<Pose["segmentation"]>["mask"],
): Promise<IPhotoEngineMask> {
  const mask: Tensor3D = await packed.toTensor();
  const channel: Tensor = tidy((): Tensor =>
    slice(mask, [0, 0, 0], [-1, -1, 1]),
  );
  try {
    const values: Float32Array = await channel.data<"float32">();
    return {
      width: mask.shape[1],
      height: mask.shape[0],
      probabilities: new Float32Array(values),
    };
  } finally {
    channel.dispose();
    mask.dispose();
  }
}
