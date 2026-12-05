/**
 * A seated presentation's ready station before the chest.
 */
export interface IHumanWeaponPresentReady {
  /**
   * How far ahead of the eye along the floor line to the target, a share of
   * the arm's reach from the shoulder to the grip (upper arm, forearm and
   * half the hand).
   */
  ahead: number;

  /**
   * How far below the eye, a share of the stature: about the drop from the
   * eye to the breastbone.
   */
  below: number;
}
