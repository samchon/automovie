import type { IPrepareMountSeatSolid } from "./IPrepareMountSeatSolid";

/**
 * One fixed loading orientation over the material's sagittal line.
 */
export interface IPrepareMountSeatInput {
  /**
   * The finite seat deck whose exposed upper face bears the pelvis.
   */
  deck: IPrepareMountSeatSolid;

  /**
   * The pelvis colliders at its zero socket in the loading orientation.
   */
  pelvis: readonly IPrepareMountSeatSolid[];

  /**
   * The surrounding material, excluding the deck.
   */
  obstacles: readonly IPrepareMountSeatSolid[];
}
