/** What is wrong with the drawing of one object, while it is drawn all the same. */
export interface IDrawFault {
  /** Stable name of the kind of fault, such as `texture-missing`. */
  readonly code: string;

  /** What sets it apart from others of its kind on the same object, such as an asset. */
  readonly about?: string;

  /** What was asked for, and what is drawn instead. */
  readonly message: string;

  /** A warning names a picture that is only less exact. Default error. */
  readonly category?: "error" | "warning";
}
