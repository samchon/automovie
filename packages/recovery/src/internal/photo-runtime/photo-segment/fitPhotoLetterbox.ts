import type { IPhotoSize } from "../photo-image/IPhotoSize";
import type { IPhotoLetterbox } from "./IPhotoLetterbox";

/** Centre a whole photo inside an input of another shape without stretching it. */
export function fitPhotoLetterbox(
  photo: IPhotoSize,
  input: IPhotoSize,
): IPhotoLetterbox {
  const scale: number = Math.min(
    input.width / photo.width,
    input.height / photo.height,
  );
  return {
    width: input.width,
    height: input.height,
    scale,
    left: (input.width - photo.width * scale) / 2,
    top: (input.height - photo.height * scale) / 2,
  };
}
