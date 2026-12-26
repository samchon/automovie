import type { AutoMovieGeometryGarment } from "@automovie/geometry";
import type {
  IAutoMovieGarmentCut,
  IAutoMovieGarmentFabric,
  IAutoMovieGarmentTopology,
  IAutoMovieStagingResult,
  IAutoMovieVector3,
} from "@automovie/interface";

import { settleLooseRest } from "../loose-simulation/settleLooseRest";
import { GARMENT_STEP } from "./GARMENT_STEP";
import type { IGarmentLevel } from "./IGarmentLevel";
import type { IRaisedSolid } from "./IRaisedSolid";
import { requestGarment } from "./requestGarment";
import { readGarmentNear } from "./readGarmentNear";
import { weighGarment } from "./weighGarment";
import { writeGarmentSheet } from "./writeGarmentSheet";

/**
 * Let a cloth, sewn or still in pieces, hang on what it is worn on for a short bounded time.
 *
 * What is stitched is drawn together and what is held stays at its level, both only as far as the cloth and
 * what lies below admit.
 *
 * Its mass decides how it falls, and not how it lies at rest. So under a weight it first falls with its true mass, and
 * then finds its rest with the mass by which the solve tells its places, see `weighGarment`.
 *
 * @param topology The cloth. Its particles are the points of the sheet.
 * @param start World `XYZ` triples per particle.
 * @param solids Stationary obstacles raised for the clearance of this cloth.
 * @param stitches Pairs of particles that are drawn together.
 * @param seconds How long it moves at most.
 * @param extension The most that the cloth may give, as a share of its length.
 * @returns The places per particle, with everything that was found on the way.
 */
export function settleGarment(
  cut: Pick<IAutoMovieGarmentCut, "name" | "pattern">,
  topology: IAutoMovieGarmentTopology,
  fabric: IAutoMovieGarmentFabric,
  start: Float64Array,
  solids: readonly IRaisedSolid[],
  levels: readonly IGarmentLevel[],
  stitches: readonly (readonly [number, number])[],
  gravity: IAutoMovieVector3,
  seconds: number,
  extension: number,
  measured?: ReturnType<typeof AutoMovieGeometryGarment.measureThickness>,
): IAutoMovieStagingResult<Float64Array, Float64Array> {
  const sheet = writeGarmentSheet(
    cut,
    topology,
    fabric,
    topology.particles.flatMap((particle) => [...start.subarray(3 * particle, 3 * particle + 3)]),
    cut.name,
    topology.masses.map((_, particle) => particle),
    [],
    measured,
  );
  // Without a weight nothing falls.
  const falls: number = gravity.x !== 0 || gravity.y !== 0 || gravity.z !== 0 ? FALLS * seconds : 0;
  const heavier: number = weighGarment(sheet, extension, GARMENT_STEP, seconds - falls, readGarmentNear(fabric.thickness));
  const fallen: Float64Array = falls > 0 ? move(sheet.rest, 1, falls).value : sheet.rest;
  const answer = move(fallen.length > 0 ? fallen : sheet.rest, heavier, seconds - falls);
  const places: Float64Array = answer.value.length > 0 ? answer.value : start;
  return { ...answer, value: places };

  /** Move it on with so many times its mass and the same weight. */
  function move(rest: Float64Array, times: number, lasts: number): ReturnType<typeof settleLooseRest> {
    return settleLooseRest(
      requestGarment(
        {
          ...sheet, rest, density: times * sheet.density,
          ...(sheet.panels && { panels: sheet.panels.map((panel) => ({ ...panel, density: times * (panel.density ?? sheet.density) })) }),
        },
        fabric.thickness, solids, levels, stitches,
        { x: gravity.x / times, y: gravity.y / times, z: gravity.z / times }, lasts,
      ),
    );
  }
}

/** Share of the time in which a cloth falls with its true mass, before it finds its rest with that which fits the solve. A guess. */
const FALLS: number = 1 / 2;
