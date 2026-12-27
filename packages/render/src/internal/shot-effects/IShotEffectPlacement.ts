/** One placed shot and the shot-local second its effects are sampled at. */
export interface IShotEffectPlacement {
  /** Id of the placed shot. */
  readonly shot: string;

  /** Second on that shot's own clock. */
  readonly time: number;
  /** The selected occurrence when the same shot plays more than once. */
  readonly entryId?: string;
}
