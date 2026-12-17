/** A draw page's answer to one ordered session call. */
export interface IDrawSessionAnswer<Result> {
  /** What the page's call returned. */
  readonly result: Result;

  /** The bytes the page posted to the call's binary endpoint, if any. */
  readonly raw?: Uint8Array;
}
