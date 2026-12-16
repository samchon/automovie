/** What one provisioning run changed. */
export interface IPhotoModelProvision {
  /** Paths downloaded and written, in source order. */
  fetched: string[];

  /** Paths of files removed because no source or notice names them, sorted. */
  removed: string[];
}
