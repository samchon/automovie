/** Where a photo lies inside the input of a network, in input pixels. */
export interface IPhotoLetterbox {
  /** Input size. */
  width: number;
  height: number;

  /** Input pixels per photo pixel, equal on both axes. */
  scale: number;

  /** Left and top edge of the photo inside the input. */
  left: number;
  top: number;
}
