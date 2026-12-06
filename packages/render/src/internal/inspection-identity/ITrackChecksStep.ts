/** A tracked check step at one path. */
export interface ITrackChecksStep {
  readonly kind: "step";
  readonly path: string;
}
