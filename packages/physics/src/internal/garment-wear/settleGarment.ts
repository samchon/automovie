import type { AutoMovieGeometryGarment } from "@automovie/geometry";
import type {
  IAutoMovieGarmentCut,
  IAutoMovieGarmentFabric,
  IAutoMovieGarmentTopology,
  IAutoMovieRigLooseSheet,
  IAutoMovieStagingResult,
  IAutoMovieVector3,
} from "@automovie/interface";

import { settleLooseRest } from "../loose-simulation/settleLooseRest";
import type { IGarmentLevel } from "./IGarmentLevel";
import type { IGarmentWall } from "./IGarmentWall";
import { requestGarment } from "./requestGarment";
import { writeGarmentSheet } from "./writeGarmentSheet";

/**
 * Let a cloth, sewn or still in pieces, hang on what it is worn on for a short bounded time.
 *
 * What is stitched is drawn together and what is held stays at its level, both only as far as the cloth and
 * what lies below admit.
 *
 * @param topology The cloth. Its particles are the points of the sheet.
 * @param start World `XYZ` triples per particle.
 * @param solids Stationary obstacles raised for the clearance of this cloth.
 * @param stitches Pairs of particles that are drawn together.
 * @param seconds How long it moves at most.
 * @returns The places per particle, with everything that was found on the way.
 */
export function settleGarment(
  cut: Pick<IAutoMovieGarmentCut, "name" | "pattern">,
  topology: IAutoMovieGarmentTopology,
  fabric: IAutoMovieGarmentFabric,
  start: Float64Array,
  solids: readonly IGarmentWall[],
  levels: readonly IGarmentLevel[],
  stitches: readonly (readonly [number, number])[],
  gravity: IAutoMovieVector3,
  seconds: number,
  measured?: ReturnType<typeof AutoMovieGeometryGarment.measureThickness>,
): IAutoMovieStagingResult<Float64Array, Float64Array> {
  const sheet: IAutoMovieRigLooseSheet = writeGarmentSheet(
    cut,
    topology,
    fabric,
    topology.particles.flatMap((particle) => [...start.subarray(3 * particle, 3 * particle + 3)]),
    cut.name,
    topology.masses.map((_, particle) => particle),
    [],
    measured,
  );
  const answer = settleLooseRest(
    requestGarment(
      sheet,
      fabric.thickness,
      solids,
      levels,
      stitches,
      gravity,
      seconds,
    ),
  );
  const places: Float64Array = answer.value.length > 0 ? answer.value : start;
  return { ...answer, value: places };
}
