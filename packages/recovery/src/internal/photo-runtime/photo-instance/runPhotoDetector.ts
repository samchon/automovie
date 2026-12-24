import type { IPhotoDetectorResult } from "../../../photo/runtime/structures/IPhotoDetectorResult";
import type { IPhotoDetectorSpec } from "../../../photo/runtime/structures/IPhotoDetectorSpec";
import type { IPhotoEngineInstance } from "../../../photo/runtime/structures/IPhotoEngineInstance";
import type { IPhotoEngineSession } from "../../../photo/runtime/structures/IPhotoEngineSession";
import type { IPhotoInstance } from "../../../photo/runtime/structures/IPhotoInstance";
import type { IPhotoRegion } from "../../../photo/runtime/structures/IPhotoRegion";
import { readPhotoInstance } from "./readPhotoInstance";

/**
 * Run one detector on the pixels of one region and carry its findings onto
 * the photo.
 *
 * An engine that throws is reported without its message, which could quote
 * the photo.
 *
 * @param spec The detector.
 * @param session Its open engine.
 * @param region The region the pixels were cut from.
 * @param image The region's pixels, possibly shrunk.
 * @returns Every instance it found, or the failure.
 */
export async function runPhotoDetector(
  spec: IPhotoDetectorSpec,
  session: IPhotoEngineSession,
  region: IPhotoRegion,
  image: ImageData,
): Promise<IPhotoDetectorResult<IPhotoInstance[]>> {
  let found: IPhotoDetectorResult<IPhotoEngineInstance[]>;
  try {
    found = await session.detect(image);
  } catch {
    return {
      success: false,
      reason: "detector",
      message: `The ${spec.id} detector failed on the photo`,
    };
  }
  if (!found.success) return found;
  const instances: IPhotoInstance[] = [];
  for (const raw of found.value) {
    const read: IPhotoDetectorResult<IPhotoInstance> = readPhotoInstance(
      spec,
      raw,
      region,
      image,
    );
    if (!read.success) return read;
    instances.push(read.value);
  }
  return { success: true, value: instances };
}
