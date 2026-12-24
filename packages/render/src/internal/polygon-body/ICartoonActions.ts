/** The admitted actions of one cartoon expression. */
export interface ICartoonActions {
  /** Left and right intensity of each named action. An absent side is null. */
  readonly intensities: ReadonlyMap<
    string,
    readonly [left: number | null, right: number | null]
  >;

  /** Requested fields that the cartoon has no mark for. */
  readonly unsupported: readonly string[];
}
