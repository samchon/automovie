import type { IPhotoControlErrors } from "./IPhotoControlErrors";
import type { IPhotoFitLayout } from "./IPhotoFitLayout";
import type { IPhotoModel } from "./tensor/IPhotoModel";

/**
 * A trained silhouette model that describes itself.
 *
 * The number and names of the controls, views and levels come from the
 * coefficient document. A model of another body or with other sections needs no
 * other program.
 */
export interface IPhotoFit extends IPhotoFitLayout {
  /**
   * Ridge penalty the errors were measured with: how many observations of a
   * zero slope each standardized reading starts from. It keeps nearly equal
   * readings solvable and loses its weight as the training grows.
   */
  readonly penalty: number;

  readonly model: IPhotoModel;

  /** One row for each set of views the model was tested with. */
  readonly errors: readonly IPhotoControlErrors[];
}
