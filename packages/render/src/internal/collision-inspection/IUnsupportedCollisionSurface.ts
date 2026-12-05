/**
 * A surface the collector cannot pose, so a search over it is incomplete.
 */
export interface IUnsupportedCollisionSurface {
  readonly success: false;
  readonly type: "incomplete";
}
