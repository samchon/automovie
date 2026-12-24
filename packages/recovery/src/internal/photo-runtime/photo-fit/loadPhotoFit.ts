import type { PhotoModelLoader } from "../../../photo/runtime/structures/PhotoModelLoader";
import type { IPhotoModelFile } from "../photo-model/IPhotoModelFile";
import { BODY_FIT_DESCRIPTION } from "./BODY_FIT_DESCRIPTION";
import { BODY_FIT_PIN } from "./BODY_FIT_PIN";
import type { IPhotoFitReader } from "./IPhotoFitReader";
import { photoCoefficientReader } from "./photoCoefficientReader";
import { preparePhotoFit } from "./preparePhotoFit";

/** Share the most recent silhouette model between its layout and its estimates. */
export const loadPhotoFit: (
  models?: string | PhotoModelLoader,
  file?: IPhotoModelFile,
) => Promise<IPhotoFitReader> = photoCoefficientReader<IPhotoFitReader>(
  BODY_FIT_PIN,
  (read: () => Promise<ArrayBuffer>, file: IPhotoModelFile) =>
    preparePhotoFit(
      read,
      file.sha256 === BODY_FIT_PIN.sha256 ? BODY_FIT_DESCRIPTION : undefined,
    ),
);
