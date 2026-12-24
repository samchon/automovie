import type {
  IAutoMovieGarmentSupport,
  IAutoMovieGeometryError,
  IAutoMovieResult,
} from "@automovie/interface";

import type { IGarmentObstacle } from "../garment-barrier/IGarmentObstacle";
import { garmentContact } from "../garment-contact/garmentContact";
import { prepareStationaryGarmentSkin } from "../garment-contact/prepareStationaryGarmentSkin";

/**
 * Prepare the check that a cloth keeps clear of the skin, itself and the garments
 * below it.
 *
 * @param indices Particle triples of the cloth's faces.
 * @returns The findings of one pose, or null for a clear one.
 */
export function prepareGarmentClearance(props: {
  support: Pick<IAutoMovieGarmentSupport, "wearer" | "fabric" | "clearance">;
  under: readonly IGarmentObstacle[];
  indices: readonly number[];
  /** Cloth particles. */
  count: number;
  /** The vertex each particle becomes once its seams are closed. */
  sewn?: readonly number[];
}): IAutoMovieResult<
  (pose: Float64Array) => readonly IAutoMovieGeometryError[] | null,
  IAutoMovieGeometryError,
  null
> {
  const { support: { wearer, fabric, clearance }, under, indices, count, sewn } = props;
  const skin = prepareStationaryGarmentSkin(
    wearer.positions,
    wearer.indices,
    count,
  );
  if (!skin.success) return skin;
  return {
    success: true,
    value: (pose): readonly IAutoMovieGeometryError[] | null => {
      const trial = {
        cloth: { start: pose, end: pose, indices, deviation: 0 },
        selfClearance: fabric.thickness,
        clearance,
        activation: 0,
        timeTolerance: 1,
        budget: 1,
        ...(sewn ? { sewn } : {}),
      };
      const result = skin.value.check(trial);
      if (!result.success) return result.errors;
      for (const { positions, indices, clearance } of under) {
        const wearer = {
          start: positions,
          end: positions,
          indices,
          deviation: 0,
        };
        const layer = garmentContact(
          { ...trial, wearer, clearance },
          undefined,
          false,
        );
        if (!layer.success) return layer.errors;
      }
      return null;
    },
  };
}
