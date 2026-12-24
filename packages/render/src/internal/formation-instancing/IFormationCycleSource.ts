/** One cycle that is baked. */
export interface IFormationCycleSource {
  /** The name that a cue selects it by. */
  readonly motion: string;

  /** Even samples that are baked. */
  readonly samples: number;

  /** Whether it holds its last sample instead of going on with the first. */
  readonly once: boolean;

  readonly periodSeconds: number;

  /** Metres a member goes in one cycle. */
  readonly strideMeters: number;

  /** Put the model where it is at an even phase of the cycle, by its number. */
  readonly place: (sample: number) => void;
}
