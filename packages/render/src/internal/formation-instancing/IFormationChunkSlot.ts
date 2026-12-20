import type { AutoMovieGeometryPopulationFormation } from "@automovie/geometry";
import type { IAutoMovieFormationSlot } from "@automovie/interface";
import type * as THREE from "three";

/** An anonymous member and its fixed reform endpoints. */
export interface IFormationChunkSlot
  extends Pick<
    IAutoMovieFormationSlot,
    "slot" | "position" | "facingDeg" | "motionPhase"
  > {
  /** Base instance orientation shared by slots with this heading. */
  baseMatrix: THREE.Matrix4;

  positionAt: ReturnType<AutoMovieGeometryPopulationFormation.IFormationSlots["prepareMember"]>;
}
