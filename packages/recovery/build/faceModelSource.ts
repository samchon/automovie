import fs from "node:fs";
import path from "node:path";

import { FACE_FIT_PIN } from "../src/internal/photo-runtime/face-fit/FACE_FIT_PIN";
import type { IPhotoModelSource } from "./IPhotoModelSource";

/** Revision used to train the package's original synthetic preview. */
export const FACE_TRAINING_REVISION = "8f0867d787eca00a07c31626864d8e23078d5216";

/** Resolve the coefficients beside the installed script, independent of the host's cwd. */
export function faceModelSource(directory: string): IPhotoModelSource {
  return {
    folder: "",
    file: FACE_FIT_PIN,
    url: `https://github.com/samchon/automovie/blob/${FACE_TRAINING_REVISION}/packages/recovery/build/trainPhotoFit.ts`,
    read: (): ArrayBuffer => new Uint8Array(fs.readFileSync(path.join(directory, FACE_FIT_PIN.name))).buffer,
  };
}
