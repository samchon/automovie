/*
 * Where a firearm is held at a ready position (`HumanWeaponFirearm.present`): a
 * region the doctrine describes, not one pose, and the arm holds the weapon
 * where in it it can.
 *
 * The region's freedoms are the muzzle's elevation, the weapon's roll about its
 * bore, and the hand's place ahead of and above the chest. The nominal pose is
 * tried first, then its rolls, and the arm's fit chooses and refines inside the
 * bounds (`prepareStrikingChosenRoll`).
 */
/**
 * A ready position's region: the muzzle's elevation, the weapon's roll about
 * its bore and the hand's place by the chest, each bounded.
 */
export interface IHumanFirearmReadyReady {
  /**
   * The muzzle's elevation above level, degrees: the least, the greatest and
   * the nominal.
   */
  elevation: readonly [number, number, number];

  /**
   * How far the weapon may roll about its bore either way, degrees.
   */
  roll: number;

  /**
   * The hand's place ahead of the chest, shares of the arm: the least, the
   * greatest and the nominal.
   */
  ahead: readonly [number, number, number];

  /**
   * The hand's height above the chest, shares of the arm: the least, the
   * greatest (null: the shoulder's height) and the nominal.
   */
  rise: readonly [number, number | null, number];
}
