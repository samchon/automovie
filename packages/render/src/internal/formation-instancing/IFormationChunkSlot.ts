import type { AutoMovieEnginePopulationFormation } from "@automovie/engine";
import type { IAutoMovieFormationSlot } from "@automovie/interface";
import type * as THREE from "three";

/** An anonymous member and its fixed reform endpoints. */
export interface IFormationChunkSlot extends IAutoMovieFormationSlot {
  /** Base instance orientation shared by slots with this heading. */
  baseMatrix: THREE.Matrix4;

  positionAt: ReturnType<AutoMovieEnginePopulationFormation.IFormationSlots["prepareMember"]>;
}
