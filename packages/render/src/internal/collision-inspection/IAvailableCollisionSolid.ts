import type { ICollisionSolid } from "./ICollisionSolid";

export interface IAvailableCollisionSolid {
  readonly success: true;
  readonly solid: ICollisionSolid;
}
