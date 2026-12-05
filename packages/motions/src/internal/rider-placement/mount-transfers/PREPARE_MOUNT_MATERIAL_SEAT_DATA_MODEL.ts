import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type { IAutoMovieRigidTransform } from "@automovie/interface";

/**
 * The model's unplaced frame.
 */
export const PREPARE_MOUNT_MATERIAL_SEAT_DATA_MODEL: IAutoMovieRigidTransform = {
  position: { x: 0, y: 0, z: 0 },
  rotation: AutoMovieEngineQuaternion.identity(),
};
