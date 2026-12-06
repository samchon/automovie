/**
 * The second and shot a placement's last own seek left the subject at, and the
 * subject's seek count right after it.
 *
 * While the count is unchanged no other reader (film sampling, a held
 * transition layer, a fitted framing, trail sampling or an observer visiting
 * other seconds) has moved the subject, so a later pass at the same second and
 * shot finds it exactly as that seek left it, mouth record and soft props
 * included.
 */
export interface IDrawSettledPlacement {
  /** The output second placed. */
  readonly seconds: number;

  /** The placed sequence entry, or null for the subject's own clock. */
  readonly entry: number | null;

  /** The placed shot, or null for the subject's own clock. */
  readonly shot: string | null;

  /** The subject's seek count right after the placement. */
  readonly seeks: number;
}
