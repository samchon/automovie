/** Mean absolute errors on held-out bodies seen in one set of views. */
export interface IPhotoControlErrors {
  /** The views every held-out reading was complete in. */
  readonly views: readonly string[];

  /** One error per control, in the control's own unit. */
  readonly values: readonly number[];
}
