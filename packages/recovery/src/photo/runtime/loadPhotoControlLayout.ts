import type { IPhotoFitLayout } from "../../internal/photo-runtime/photo-fit/IPhotoFitLayout";
import { loadPhotoFit } from "../../internal/photo-runtime/photo-fit/loadPhotoFit";
import type { IPhotoModelFile } from "../../internal/photo-runtime/photo-model/IPhotoModelFile";
import type { PhotoModelLoader } from "./structures/PhotoModelLoader";

/**
 * Read which views and levels a silhouette model needs and which controls it
 * estimates.
 *
 * Pass the levels and views to fitPhotoProfile before estimatePhotoControls.
 */
export async function loadPhotoControlLayout(
  models?: string | PhotoModelLoader,
  file?: IPhotoModelFile,
): Promise<IPhotoFitLayout> {
  const { controls, views, levels }: IPhotoFitLayout = (await loadPhotoFit(
    models,
    file,
  )).fit;
  return structuredClone({ controls, views, levels });
}
