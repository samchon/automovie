/** A text file the folder keeps beside the pinned files. */
export interface IPhotoModelNotice {
  /** Path under the models root, with `/` separators. */
  path: string;

  /** The file's whole text. */
  text: string;
}
