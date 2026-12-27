import type { AutoMovieGeometryGarment } from "@automovie/geometry";
import type {
  IAutoMovieGarmentCut,
  IAutoMovieGarmentFabric,
  IAutoMovieGarmentTopology,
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
 * Let a cloth, sewn or still in pieces, come to rest on what it is worn on.
 *
 * What is stitched is drawn together and what is held stays at its level, both only as far as the cloth and
 * what lies below admit.
 *
 * Where no time is stated its rest is sought once. Its mass decides how it falls, and not how it lies at rest. So in a stated
 * time it first falls with its true mass, and then goes on with the mass by which the steps tell its places, see
 * `weighGarment`.
 *
 * @param topology The cloth. Its particles are the points of the sheet.
 * @param start World `XYZ` triples per particle.
 * @param solids Stationary obstacles raised for the clearance of this cloth.
 * @param stitches Pairs of particles that are drawn together.
 * @param seconds How long it moves at most, or `undefined` to seek its rest.
 * @param extension The most that the cloth may give, as a share of its length.
 * @returns The places per particle, with everything that was found on the way, and whether they are known to be its rest.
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
  seconds: number | undefined,
  extension: number,
  measured?: ReturnType<typeof AutoMovieGeometryGarment.measureThickness>,
): ReturnType<typeof settleLooseRest> {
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
  const answer = seconds === undefined ? move(sheet.rest, 1, undefined) : moveFor(seconds);
  return { ...answer, value: answer.value.length > 0 ? answer.value : start };

  /** Let it move for a time, first with its true mass and then with the one by which the steps tell its places. */
  function moveFor(seconds: number): ReturnType<typeof settleLooseRest> {
    const { falls, times } = weighGarment(
      sheet, extension, GARMENT_STEP, seconds, readGarmentNear(fabric.thickness),
      Math.sqrt(gravity.x * gravity.x + gravity.y * gravity.y + gravity.z * gravity.z),
    );
    const first = falls > 0 ? move(sheet.rest, 1, falls) : null;
    return move(first?.value.length ? first.value : sheet.rest, times, seconds - falls);
  }

  /** Move it on with so many times its mass and the same weight. */
  function move(rest: Float64Array, times: number, lasts: number | undefined): ReturnType<typeof settleLooseRest> {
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
