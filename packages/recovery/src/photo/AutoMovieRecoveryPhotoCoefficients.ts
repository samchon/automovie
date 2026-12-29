import type { IFaceModel } from "../internal/photo-runtime/face-fit/IFaceModel";
import { createFaceFitReader } from "../internal/photo-runtime/face-fit/createFaceFitReader";
import type { IPhotoCoefficientReader } from "../internal/photo-runtime/photo-fit/IPhotoCoefficientReader";
import type { IPhotoFitLayout } from "../internal/photo-runtime/photo-fit/IPhotoFitLayout";
import type { IPhotoFitReader } from "../internal/photo-runtime/photo-fit/IPhotoFitReader";
import { createPhotoFitReader } from "../internal/photo-runtime/photo-fit/createPhotoFitReader";
import { estimatePhotoFitControls } from "../internal/photo-runtime/photo-fit/estimatePhotoFitControls";
import type { IPhotoModelFile } from "../internal/photo-runtime/photo-model/IPhotoModelFile";
import type { IPhotoControlEstimate } from "./runtime/IPhotoControlEstimate";
import type { PhotoModelLoader } from "./runtime/structures/PhotoModelLoader";

/**
 * Caller-owned store for verified silhouette and face photo coefficient models.
 *
 * Each instance reuses the most recently committed silhouette and face models
 * while their source identity, filename, byte length and SHA-256 digest stay
 * unchanged. Independent instances never share state, failed loads leave
 * earlier committed models intact, and `close()` releases all held models and
 * prepared predictors.
 */
export class AutoMovieRecoveryPhotoCoefficients {
  private readonly body: IPhotoCoefficientReader<IPhotoFitReader> =
    createPhotoFitReader();
  private readonly face: IPhotoCoefficientReader<IFaceModel> =
    createFaceFitReader();

  /**
   * Read which views and levels a silhouette model needs and which controls it
   * estimates, reusing the decoded model held by this instance when unchanged.
   */
  public async loadControlLayout(
    models?: string | PhotoModelLoader,
    file?: IPhotoModelFile,
  ): Promise<IPhotoFitLayout> {
    const { controls, views, levels }: IPhotoFitLayout = (
      await this.body.load(models, file)
    ).fit;
    return structuredClone({ controls, views, levels });
  }

  /**
   * Estimate synthetic mesh controls using this instance's silhouette model,
   * reusing prepared projections while the model source and file stay unchanged.
   */
  public async estimateControls(
    profile: (number | null)[],
    models?: string | PhotoModelLoader,
    file?: IPhotoModelFile,
  ): Promise<IPhotoControlEstimate | null> {
    return estimatePhotoFitControls(
      await this.body.load(models, file),
      profile,
    );
  }

  /**
   * Read and validate a face projection model, reusing the frozen snapshot held
   * by this instance while the model source and file stay unchanged.
   */
  public loadFaceFit(
    models?: string | PhotoModelLoader,
    file?: IPhotoModelFile,
  ): Promise<IFaceModel> {
    return this.face.load(models, file);
  }

  /** Release all held coefficient models, prepared predictors and pending state. */
  public close(): void {
    this.body.close();
    this.face.close();
  }
}
