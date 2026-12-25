import type { IPhotoHairResult } from "../../../photo/runtime/structures/IPhotoHairResult";
import type { IPhotoSegmentation } from "../../../photo/runtime/structures/IPhotoSegmentation";

/**
 * Read the class `hair` of a segmented photo.
 *
 * @throws {Error} When the segmenter knows no such class.
 */
export function selectPhotoHair(
  segmentation: IPhotoSegmentation,
): IPhotoHairResult {
  const index: number = segmentation.classes.findIndex(
    ({ name }: IPhotoSegmentation["classes"][number]): boolean => name === "hair",
  );
  if (index < 0) throw new Error("The segmenter has no class hair");
  return {
    reading: segmentation.classes[index]!.reading,
    mask: Uint8Array.from(
      segmentation.labels,
      (label: number): number => (label === index ? 1 : 0),
    ),
  };
}
