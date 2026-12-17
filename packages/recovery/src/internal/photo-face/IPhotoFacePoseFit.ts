import type { IPhotoFacePose } from "../../photo/fit/IPhotoFacePose";

/** A portrait pose and the rotation it decomposes. */
export interface IPhotoFacePoseFit {
  pose: IPhotoFacePose;

  /**
   * Row-major rotation from canonical face axes to camera axes, with camera x
   * to the image right, y up and z toward the viewer.
   */
  rotation: [[number, number, number], [number, number, number], [number, number, number]];
}
