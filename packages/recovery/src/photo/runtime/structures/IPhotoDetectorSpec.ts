import type { IPhotoModelGraph } from "../../../internal/photo-runtime/photo-model/IPhotoModelGraph";

/** One detector: the engine that runs it, its files and what its output means. */
export interface IPhotoDetectorSpec {
  /**
   * The detector's name in every result.
   *
   * The best instance of `person` and of `face` also stands under those
   * fields of the detection, which the measuring functions read.
   */
  id: string;

  /**
   * `blazepose` or `face-mesh`, which the packaged worker holds, or a module
   * under the models root whose default export is an {@link IPhotoEngine},
   * such as `engines/horse.js`.
   */
  engine: string;

  /** Whether it reads the whole photo or each region of the request. */
  reads: "photo" | "region";

  /**
   * Most pixels of an image worth giving to it, when the host states no
   * limit. Omit it to read the photo or region unreduced.
   *
   * @type uint32
   * @exclusiveMinimum 0
   */
  pixels?: number;

  /** Its files by the role the engine asks for. */
  graphs: Record<string, IPhotoModelGraph>;

  /**
   * Names for the engine's outputs, each with its index there. Outputs
   * without a name are dropped. Omit it to keep them all in the engine's
   * order, which the fit of a portrait needs from the detector `face`.
   */
  points?: Record<string, number>;

  /** Options of the engine, which refuses one it does not know. */
  options?: Record<string, unknown>;
}
