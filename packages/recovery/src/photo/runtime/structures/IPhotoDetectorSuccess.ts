/** A value the photo detectors produced. */
export interface IPhotoDetectorSuccess<T> {
  /** Success discriminant. */
  success: true;

  /** The produced value. */
  value: T;
}
