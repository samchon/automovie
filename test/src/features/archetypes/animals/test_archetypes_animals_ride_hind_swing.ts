import {
  AutoMovieArchetypeHorse,
  AutoMovieArchetypeQuadruped,
  AutoMovieArchetypeQuadrupedGait,
  AutoMovieArchetypeTrajectory,
} from "@automovie/archetypes";
import {
  AutoMovieEngineFilmTolerance,
  AutoMovieEnginePhysics,
} from "@automovie/engine";
import type {
  IAutoMoviePhysicalShape,
  IAutoMovieRigidTransform,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

/**
 * A cantering horse's trailing hind swings on its gait's arc: a swing hoof its
 * leg can reach rises to the gait's lift at the middle of its swing.
 *
 * Scenarios:
 *
 * 1. A stock horse cantering on the left lead at 6 m/s for 6 s: each interior
 *    swing of its right (trailing) hind peaks between 40% and 60% of the swing,
 *    where the swing's rise peaks, at the gait table's hind lift times the
 *    withers height, within a planted foot's 5 mm slip.
 * 2. The left (leading) hind peaks no higher than the trailing hind's apex plus
 *    a fifth of the lift: a hoof its leg cannot reach falls short toward its
 *    goal rather than being thrown up under the hip.
 */
export function test_archetypes_animals_ride_hind_swing(): void {
  const horse: ReturnType<typeof AutoMovieArchetypeHorse.create> =
    AutoMovieArchetypeHorse.create({}, 1);
  const species: AutoMovieArchetypeQuadruped.ISpecies =
    AutoMovieArchetypeQuadruped.species(horse);
  const lift: number =
    AutoMovieArchetypeQuadrupedGait.of(species, "canter").lift.hind *
    horse.dimensions.withersHeight!;
  const ride = AutoMovieArchetypeQuadruped.ride(
    horse,
    AutoMovieArchetypeTrajectory.timed("horse", [
      { time: 0, x: 0, z: 0 },
      { time: 6, x: 0, z: 36 },
    ]),
    "canter",
  );
  // Each hind pastern's lowest point at 240 Hz.
  const heights: Record<string, { seconds: number; y: number }[]> = {};
  for (let i: number = 0; i <= 6 * 240; ++i) {
    const seconds: number = i / 240;
    const at = ride.at(seconds);
    const placement: IAutoMovieRigidTransform = {
      position: at.placement.translation,
      rotation: at.placement.rotation,
    };
    for (const shape of at.archetype.shapes() as IAutoMoviePhysicalShape[])
      if (shape.id === "leftHindPastern" || shape.id === "rightHindPastern")
        (heights[shape.id] ??= []).push({
          seconds,
          y: AutoMovieEnginePhysics.preparePhysicalShapeBounds(shape)(
            placement,
          ).min.y,
        });
  }
  // The swings: runs above the stance's ground by more than a planted
  // foot's slip, the first and last cut by the take left out.
  function apexes(id: string): { height: number; share: number }[] {
    const rows: { seconds: number; y: number }[] = heights[id]!;
    const ground: number = Math.min(
      ...rows.map((row: { seconds: number; y: number }): number => row.y),
    );
    const found: { height: number; share: number }[] = [];
    let start: number = -1;
    rows.forEach((row: { seconds: number; y: number }, k: number): void => {
      const up: boolean = row.y > ground + AutoMovieEngineFilmTolerance.SLIP;
      if (up && start < 0) start = k;
      if (!up && start > 0) {
        let apex: number = start;
        for (let j: number = start; j < k; ++j)
          if (rows[j]!.y > rows[apex]!.y) apex = j;
        found.push({
          height: rows[apex]!.y - ground,
          share:
            (rows[apex]!.seconds - rows[start]!.seconds) /
            (row.seconds - rows[start]!.seconds),
        });
      }
      if (!up) start = -1;
    });
    return found.slice(0, -1);
  }
  const trailing: { height: number; share: number }[] =
    apexes("rightHindPastern");
  const leading: { height: number; share: number }[] =
    apexes("leftHindPastern");
  TestValidator.predicate(
    "the canter has interior hind swings",
    trailing.length >= 4 && leading.length >= 4,
  );
  for (const swing of trailing)
    TestValidator.predicate(
      `the trailing hind peaks mid-swing at the lift (${swing.height} m at ${swing.share})`,
      swing.share >= 0.4 &&
        swing.share <= 0.6 &&
        Math.abs(swing.height - lift) <= AutoMovieEngineFilmTolerance.SLIP,
    );
  const highest: number = Math.max(
    ...trailing.map((swing: { height: number }): number => swing.height),
  );
  for (const swing of leading)
    TestValidator.predicate(
      `the leading hind is not thrown up (${swing.height} m)`,
      swing.height <= highest + lift / 5,
    );
}
