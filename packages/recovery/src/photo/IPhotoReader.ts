import type {
  IPhotoDetection,
  IPhotoDetectorResult,
  IPhotoRegion,
} from "./runtime";

/** A caller-owned detector for a single subject. */
export interface IPhotoReader {
  read(
    image: Blob,
    face: IPhotoRegion | null,
    signal: AbortSignal,
  ): Promise<IPhotoDetectorResult<IPhotoDetection>>;
}
