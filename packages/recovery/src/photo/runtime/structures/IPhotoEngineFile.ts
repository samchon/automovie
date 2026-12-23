/** One verified file of a graph. */
export interface IPhotoEngineFile {
  /** File name inside the graph's folder. */
  name: string;

  /** Its content. */
  bytes: ArrayBuffer;
}
