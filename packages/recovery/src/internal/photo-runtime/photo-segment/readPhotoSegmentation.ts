import type { IPhotoEngineInstance } from "../../../photo/runtime/structures/IPhotoEngineInstance";
import type { IPhotoEngineMask } from "../../../photo/runtime/structures/IPhotoEngineMask";
import type { IPhotoSegmentation } from "../../../photo/runtime/structures/IPhotoSegmentation";
import { readPhotoMask } from "../photo-mask/readPhotoMask";
import { samplePhotoGrid } from "./samplePhotoGrid";

/**
 * Give each pixel of a photo the class with the greatest probability.
 *
 * The first of equal classes wins, so a tie stays with the background when a
 * model lists it first.
 *
 * @param image The photo the engine read.
 * @param classes The names of the engine's instances, in its order.
 * @param instances One instance with a mask for each class.
 * @throws {Error} When the engine answers with another number of masks.
 */
export function readPhotoSegmentation(
  image: Pick<ImageData, "width" | "height" | "data">,
  classes: readonly string[],
  instances: readonly IPhotoEngineInstance[],
): IPhotoSegmentation {
  const masks: IPhotoEngineMask[] = instances.flatMap(
    ({ mask }: IPhotoEngineInstance): IPhotoEngineMask[] => (mask === null
      ? []
      : [mask]),
  );
  if (masks.length !== classes.length || instances.length !== classes.length)
    throw new Error(`The segmenter answers with ${masks.length} masks for ${classes.length} classes`);
  const { width, height } = image;
  const labels: Uint16Array<ArrayBuffer> = new Uint16Array(width * height);
  for (let y: number = 0; y < height; ++y)
    for (let x: number = 0; x < width; ++x) {
      let best: number = -Infinity;
      for (const [index, mask] of masks.entries()) {
        const probability: number = mask.width === width && mask.height === height
          ? mask.probabilities[y * width + x]!
          : samplePhotoGrid(
              mask.probabilities,
              mask.width,
              mask.height,
              1,
              0,
              ((x + 0.5) * mask.width) / width,
              ((y + 0.5) * mask.height) / height,
            );
        if (probability > best) {
          best = probability;
          labels[y * width + x] = index;
        }
      }
    }
  return {
    width,
    height,
    labels,
    classes: classes.map(
      (name: string, index: number): IPhotoSegmentation["classes"][number] => ({
        name,
        reading: readPhotoMask(
          image,
          Uint8Array.from(labels, (label: number): number => (label === index
            ? 1
            : 0)),
        ).value,
      }),
    ),
  };
}
