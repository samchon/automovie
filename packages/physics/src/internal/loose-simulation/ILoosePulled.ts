/** What pulls at each point at a second, three numbers for each point of the request. */
export interface ILoosePulled {
  /** Where the links carry it, metres. */
  readonly carried: Float64Array;

  /** Everything that pulls at it, metres per second squared. */
  readonly pulls: Float64Array;

  /** How fast the fluid that holds it goes by, metres per second. `null` where no fluid is stated. */
  readonly passes: Float64Array | null;

  /** The unit direction in the world that was down in the rig, as each link of the lag turns it. */
  readonly downs: readonly (readonly number[])[];
}
