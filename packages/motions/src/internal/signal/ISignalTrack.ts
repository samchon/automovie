/** What a signal makes of one coordinate. */
export interface ISignalTrack {
  /** Joint, share or channel. */
  readonly of: string;

  /** Its axis, where it has several. */
  readonly axis?: string;

  /** Whether the signal alone moves it. If not, the values are added. */
  readonly owned: boolean;

  /** Its values in the order of time, at seconds after the begin of the act. */
  readonly keys: readonly ISignalTrack.IKey[];
}
export namespace ISignalTrack {
  /** One value. */
  export interface IKey {
    readonly second: number;
    readonly value: number;
  }
}
