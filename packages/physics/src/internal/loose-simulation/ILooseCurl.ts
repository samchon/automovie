/** Two neighbouring pieces of a cord whose bend needs its twist, because it is bent at rest, flat, or remembers a bend. */
export interface ILooseCurl {
  /** Its three points. */
  readonly points: readonly [number, number, number];

  /** Both pieces, the first one from the first point to the second. */
  readonly pieces: readonly [number, number];

  /** Newton metres for each radian of a bend between both. In a flat cord that over its flat side. */
  readonly bend: number;

  /** What a flat cord does within its flat side. `null` for a cord that bends alike to all sides. */
  readonly flat: ILooseCurl.IFlat | null;

  /** The same of a twist. */
  readonly twist: number;
}
export namespace ILooseCurl {
  /** The flat side at both pieces. */
  export interface IFlat {
    /** Newton metres for each radian of a bend within the flat side. */
    readonly bend: number;

    /** The unit direction of each piece at rest, and one out of its flat side. */
    readonly sides: readonly { readonly line: readonly number[]; readonly out: readonly number[] }[];
  }
}
