/** Two neighbouring pieces of a cord whose bend needs its twist, because it is bent at rest or remembers a bend. */
export interface ILooseCurl {
  /** Its three points. */
  readonly points: readonly [number, number, number];

  /** Both pieces, the first one from the first point to the second. */
  readonly pieces: readonly [number, number];

  /** Newton metres for each radian of a bend between both. */
  readonly bend: number;

  /** The same of a twist. */
  readonly twist: number;
}
