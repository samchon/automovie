/** How far one limb goal's pose stands from what another holds. */
export interface IHumanLimbGoalGap {
  /** Metres between the contact sites. */
  distance: number;

  /** Degrees of the turns the contact holds. */
  turn: number;

  /** Metres between two placed middle joints; 0 unless both are placed. */
  bend: number;
}
