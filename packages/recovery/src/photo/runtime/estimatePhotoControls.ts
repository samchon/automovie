import type { IPhotoControlEstimate } from "./IPhotoControlEstimate";
export type { IPhotoControlEstimate } from "./IPhotoControlEstimate";

import type { IPhotoControl } from "../../internal/photo-runtime/photo-fit/IPhotoControl";
import type { IPhotoControlErrors } from "../../internal/photo-runtime/photo-fit/IPhotoControlErrors";
import type { IPhotoFitReader } from "../../internal/photo-runtime/photo-fit/IPhotoFitReader";
import { loadPhotoFit } from "../../internal/photo-runtime/photo-fit/loadPhotoFit";
import { selectPhotoErrors } from "../../internal/photo-runtime/photo-fit/selectPhotoErrors";
import type { IPhotoModelFile } from "../../internal/photo-runtime/photo-model/IPhotoModelFile";
import type { PhotoModelLoader } from "./structures/PhotoModelLoader";

/**
 * Estimate synthetic mesh controls, keeping observed Human measures separate.
 *
 * @param profile Widths from fitPhotoProfile at the model's own levels and
 * views, which loadPhotoControlLayout reads.
 * @param models Where the coefficient files are served, or a function that reads one.
 * @param file Another silhouette document than the packaged one, by name,
 * length and digest. It describes its own controls, views and levels.
 * @see [Every way and when it fits](https://github.com/samchon/automovie/blob/master/packages/recovery/README.md#choose-a-way)
 */
export async function estimatePhotoControls(
  profile: (number | null)[],
  models?: string | PhotoModelLoader,
  file?: IPhotoModelFile,
): Promise<IPhotoControlEstimate | null> {
  const { fit, predict }: IPhotoFitReader = await loadPhotoFit(models, file);
  const [controls] = await predict([profile]);
  const errors: IPhotoControlErrors | null = selectPhotoErrors(fit, profile);
  if (!controls || errors === null) return null;
  return {
    names: fit.controls.map(({ name }: IPhotoControl): string => name),
    controls,
    errors: errors.values.slice(),
  };
}
