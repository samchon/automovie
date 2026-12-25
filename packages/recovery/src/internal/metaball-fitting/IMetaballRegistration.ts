import type { IAutoMovieRecoveryRegistration } from "@automovie/interface";

/** A source registration whose every name is present and unique. */
export interface IMetaballRegistration {
  /** Name of the source, or a stand-in for a blank one. */
  source: string;

  /** Component names in the given order, with stand-ins for blank or repeated ones. */
  ids: string[];

  /** Copy of the registration, with stand-ins for a blank frame or pose and a unit without a length. */
  registration: IAutoMovieRecoveryRegistration;

  /** One line for every stand-in. */
  diagnostics: string[];
}
