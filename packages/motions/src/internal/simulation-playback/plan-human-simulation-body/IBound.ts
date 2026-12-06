import type { IGrip as IBindHumanSimulationGripsGrip } from "../bind-human-simulation-grips/IGrip";

/**
 * A grip the performer holds.
 */
export interface IBound {
  /** The grip. */
  grip: IBindHumanSimulationGripsGrip;

  /** The step its receiver is released at. */
  release: number;

  /** Its receiver. */
  partner: string;

  /** Its binding's id. */
  id: string;

  /** Its chain's segments by their places. */
  places: readonly number[];
}
