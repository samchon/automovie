import type { IPhotoMaskReading } from "../../../internal/photo-runtime/photo-mask/IPhotoMaskReading";

/** The class of every pixel of a photo. */
export interface IPhotoSegmentation {
  /** Size of the photo that was read. */
  width: number;
  height: number;

  /** Row-major place of each pixel's class in `classes`, top row first. */
  labels: Uint16Array<ArrayBuffer>;

  /** Every class of the model in its order. */
  classes: {
    name: string;

    /** Its colour and bounds, or null when no opaque pixel has it. */
    reading: IPhotoMaskReading | null;
  }[];
}
