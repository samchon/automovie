/** A collision check stopped by a limit, with the reason. */
export interface ICollisionCheckLimit {
  kind: "limit";
  reason: string;
}
