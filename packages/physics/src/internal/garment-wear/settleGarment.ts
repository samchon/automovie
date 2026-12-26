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
import type { IGarmentObstacle } from "./IGarmentObstacle";
import { raiseObstacles } from "./raiseObstacles";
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
 * @param obstacles What the cloth lies on, each with the least distance that its middle keeps.
 * @param stitches Pairs of particles that are drawn together.
 * @param seconds How long it moves at most.
 * @returns The places per particle, with everything that was found on the way.
 */
export function settleGarment(
  cut: Pick<IAutoMovieGarmentCut, "name" | "pattern">,
  topology: IAutoMovieGarmentTopology,
  fabric: IAutoMovieGarmentFabric,
  start: Float64Array,
  obstacles: readonly IGarmentObstacle[],
  levels: readonly IGarmentLevel[],
  stitches: readonly (readonly [number, number])[],
  gravity: IAutoMovieVector3,
  seconds: number,
): IAutoMovieStagingResult<Float64Array, Float64Array> {
  const sheet: IAutoMovieRigLooseSheet = writeGarmentSheet(
    cut,
    topology,
    fabric,
    topology.particles.flatMap((particle) => [...start.subarray(3 * particle, 3 * particle + 3)]),
    cut.name,
    topology.masses.map((_, particle) => particle),
    [],
  );
  const answer = settleLooseRest(
    requestGarment(
      sheet,
      fabric.thickness,
      raiseObstacles(obstacles, fabric.thickness),
      levels,
      stitches,
      gravity,
      seconds,
    ),
  );
  const places: Float64Array = answer.value.length > 0 ? answer.value : start;
  return { ...answer, value: places };
}
