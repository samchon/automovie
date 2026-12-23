/** The body at one beat of a form. */
export interface IMartialBeat {
  /** Degrees the knee of the stepping leg and that of the standing leg are bent. */
  readonly knees: readonly [lead: number, rear: number];

  /** Degrees the body tilts forward. */
  readonly pitch: number;

  /** Degrees the body turns its front away from the stepping foot's side; square when absent. */
  readonly blade?: number;

  /** Seconds from the beat before. The first beat takes the seconds of the step. */
  readonly seconds: number;
}
