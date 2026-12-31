import type { IPhotoModelFile } from "../photo-model/IPhotoModelFile";
import { BODY_FIT_DESCRIPTION } from "./BODY_FIT_DESCRIPTION";
import { BODY_FIT_PIN } from "./BODY_FIT_PIN";
import type { IPhotoCoefficientReader } from "./IPhotoCoefficientReader";
import type { IPhotoFitReader } from "./IPhotoFitReader";
import { photoCoefficientReader } from "./photoCoefficientReader";
import { preparePhotoFit } from "./preparePhotoFit";

/** Create a caller-owned silhouette coefficient reader with explicit release. */
export function createPhotoFitReader(): IPhotoCoefficientReader<IPhotoFitReader> {
  return photoCoefficientReader<IPhotoFitReader>(
    BODY_FIT_PIN,
    (read: () => Promise<ArrayBuffer>, file: IPhotoModelFile) =>
      preparePhotoFit(
        read,
        file.sha256 === BODY_FIT_PIN.sha256 ? BODY_FIT_DESCRIPTION : undefined,
      ),
  );
}
