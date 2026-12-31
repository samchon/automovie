/** A pair that the motion check leaves to another check, with the reason. */
export interface IExcludedCollisionCheck {
  kind: "excluded";
  reason: string;
}
