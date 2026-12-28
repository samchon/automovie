import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";

import { FACE_FIT_PIN } from "../../src/internal/photo-runtime/face-fit/FACE_FIT_PIN";
import { decodeFaceFit } from "../../src/internal/photo-runtime/face-fit/faceModel";
import { verifyPhotoModelFile } from "../../src/internal/photo-runtime/photo-model/verifyPhotoModelFile";

/**
 * Package only the pinned preview after checking it with the inference decoder.
 *
 * It reads the coefficients from the package's own directory, where the asset
 * build runs.
 */
export async function prepareFaceAsset(directory: string): Promise<void> {
  const bytes: Uint8Array<ArrayBuffer> =
    new Uint8Array(
      await readFile(path.resolve("scripts/photo-install", FACE_FIT_PIN.name)),
    );
  if (!(await verifyPhotoModelFile(FACE_FIT_PIN, bytes.buffer)))
    throw new Error("The packaged preview differs from the trained face projection.");
  await decodeFaceFit(bytes.buffer, "preview");
  await writeFile(path.join(directory, FACE_FIT_PIN.name), bytes);
}
