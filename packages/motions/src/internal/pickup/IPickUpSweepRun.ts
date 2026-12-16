import type { IAutoMovieResolvedBones } from "@automovie/interface";

/** The first run of instants a pickup sweep reads the arm crossing the body. */
export interface IPickUpSweepRun {
  /** The variant's tag. */
  type: "run";

  /** The first crossing instant read, seconds. */
  first: number;

  /** The last crossing instant read before the arm reads clear again, seconds. */
  last: number;

  /** The deepest instant read in the run, seconds. */
  time: number;

  /** The arm's reading there, degrees past the skin allowance. */
  degrees: number;

  /** The bones read there. */
  bones: IAutoMovieResolvedBones;
}
