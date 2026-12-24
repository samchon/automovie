import type { IPhotoEngineInstance } from "../../../photo/runtime/structures/IPhotoEngineInstance";

/** A detector of a TensorFlow.js package, built from graphs in memory. */
export interface ITensorDetector {
  /** Read one image without state from an earlier one. */
  detect(image: ImageData): Promise<IPhotoEngineInstance[]>;

  /** Release its graphs. */
  dispose(): void;
}
