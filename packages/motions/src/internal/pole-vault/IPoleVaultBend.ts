import type { IPoleVaultBendChain } from "./IPoleVaultBendChain";

/** Readers of the pole's shape and articulation during the planted swing. */
export interface IPoleVaultBend {
  /*
   * The hinges' ids, from the tip up.
   */
  hinges: readonly string[];

  /*
   * A hinge's travel at a second of the swing, degrees: the turn from the
   * link below it to the link above.
   * Parameter k: The hinge's index in `hinges`.
   * Parameter t: Seconds after the plant.
   * Returns: The travel.
   */
  turn(k: number, t: number): number;

  /*
   * The chain at a second of the swing.
   * Parameter t: Seconds after the plant.
   * Returns: Its chord and the held link's direction.
   */
  chain(t: number): IPoleVaultBendChain;
}
