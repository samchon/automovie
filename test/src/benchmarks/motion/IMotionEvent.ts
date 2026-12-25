/** Something that a measured movement does at one instant, as the `events` of a row list it. */
export interface IMotionEvent {
  /** Second. */
  readonly second: number;

  /** What happens, such as `impact`. */
  readonly kind: string;

  /** Whom it happens to. */
  readonly subject: string;

  /** With whom, or `null` when nobody else takes part. */
  readonly counterpart: string | null;
}
