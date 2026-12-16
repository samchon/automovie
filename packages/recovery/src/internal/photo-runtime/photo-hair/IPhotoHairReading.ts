/** Pixel rows include the first and last opaque hair pixels in the working image. */
export interface IPhotoHairReading {
  pixel: Uint8ClampedArray;
  top: number;
  bottom: number;
  cropped: boolean;
  count: number;
}
