/** One cycle that is baked. */
export interface IFormationCycleSource {
  /** The name that a cue selects it by. */
  readonly motion: string;

  readonly periodSeconds: number;

  /** Metres a member goes in one cycle. */
  readonly strideMeters: number;

  /** Put the model where it is at an even phase of the cycle, by its number. */
  readonly place: (sample: number) => void;
}
