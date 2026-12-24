/** One cycle that is baked, from poses or from a motion. */
export interface IFormationCycleSource {
  /** The name that a cue selects it by. */
  readonly gait: string;

  readonly periodSeconds: number;

  /** Metres a member goes in one cycle. Absent, they are measured from the lowest parts. */
  readonly strideMeters?: number;

  /** Put the model where it is at an even phase of the cycle, by its number. */
  readonly place: (sample: number) => void;
}
