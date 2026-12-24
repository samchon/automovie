import type { IPhotoModelGraph } from "../../../internal/photo-runtime/photo-model/IPhotoModelGraph";

/** One model that gives every pixel of a photo a class. */
export interface IPhotoSegmenterSpec {
  /** The name a caller asks for. `PhotoDetector.hair` asks for `hair`. */
  id: string;

  /**
   * `tflite-segmenter`, which the packaged worker holds, or a module under the
   * models root whose default export is an {@link IPhotoEngine} that answers
   * with one masked instance for each class.
   */
  engine: string;

  /** Its files by the role the engine asks for. */
  graphs: Record<string, IPhotoModelGraph>;

  /**
   * The names of its classes in the model's order.
   *
   * A model with a single foreground value has two, the background first.
   *
   * @minItems 1
   */
  classes: string[];

  /** Options of the engine, which refuses one it does not know. */
  options?: Record<string, unknown>;

  /** Source and licence of the model, which the installer writes beside it. */
  notice?: string;
}
