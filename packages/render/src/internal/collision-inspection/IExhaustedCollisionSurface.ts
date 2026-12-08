/**
 * A surface whose vertices exceed the remaining posing allowance.
 */
export interface IExhaustedCollisionSurface {
  readonly success: false;
  readonly type: "budget";
}
