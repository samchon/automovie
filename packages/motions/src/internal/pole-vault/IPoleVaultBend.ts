import type { IPoleVaultBendChain } from "./IPoleVaultBendChain";

/** Readers of the pole's shape and articulation during the planted swing. */
export interface IPoleVaultBend {
  /**
   * The hinges' ids, from the tip up.
   */
  hinges: readonly string[];

  /**
   * A hinge's travel at a second of the swing, degrees.
   *
   *   The travel is the turn from the link below it to the link above.
   *
   * @param k The hinge's index in `hinges`.
   * @param t Seconds after the plant.
   * @returns The travel.
   */
  turn(k: number, t: number): number;

  /**
   * The chain at a second of the swing.
   *
   * @param t Seconds after the plant.
   * @returns Its chord and the held link's direction.
   */
  chain(t: number): IPoleVaultBendChain;
}
