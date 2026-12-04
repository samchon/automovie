import { AutoMovieEngineWaterSurface } from "@automovie/engine";
import type {
  IAutoMovieWaterSurfaceGerstner,
  IAutoMovieWaterSurfaceSea,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { nclose } from "../../internal/nclose";
import { vclose } from "../../internal/vclose";

/**
 * Pin the world and rest-coordinate readings of one deep-water wave.
 *
 * Scenarios:
 * 1. The 30° phase displaces the origin horizontally and lifts it above rest.
 * 2. The Eulerian read at that displaced point uses the corresponding
 *    Lagrangian tangent and the particle's time derivative.
 * 3. A later crest reaches full height and binds the same ground sample.
 * 4. An empty wave list, invalid geometry and a singular sum refuse.
 * 5. Invalid spectrum inputs refuse before spectral synthesis.
 * 6. Opposing crests cancel in height while a held quadrature adds their
 *    vertical rates at an off-axis world point.
 * 7. Individually finite terms can exceed the field's numeric range together.
 * 8. A steep representable normal stays upward. An overflowing phase and
 *    an inverse that stalls above film resolution fail explicitly.
 * 9. A subnormal authored direction retains its bearing. A nonzero
 *    horizontal displacement that underflows refuses during preparation.
 *
 * @evidence contracts/development/testing.md#behavioral-verification Reads particle, surface and bound ground through the public preparation and checks input admission.
 * @evidence contracts/development/testing.md#independent-expectations Uses cosine and sine of 30 degrees, deep-water angular frequency and the tangent of a trochoid with known label.
 * @evidence contracts/development/common.md#meaningful-documentation Distinguishes the material point from the displaced plan point used to query height.
 */
export function test_engine_fluid_water_surface_gerstner(): void {
  const wave: IAutoMovieWaterSurfaceGerstner.IWave = {
    direction: { x: 3, y: 20, z: 4 },
    amplitude: 0.75,
    length: 2 * Math.PI,
    steepness: 0.5,
    phase: 30,
  };
  const sea: IAutoMovieWaterSurfaceGerstner = {
    type: "gerstner",
    level: 2,
    waves: [wave],
  };
  const prepared = AutoMovieEngineWaterSurface.prepare(sea);
  if (!prepared.success) throw new Error(prepared.fix);
  const surface = prepared.value;
  const omega: number = Math.sqrt(9.80665);
  const cosine: number = Math.sqrt(3) / 2;
  const height: number = 2 + 0.75 * cosine;
  const slope: number = 0.375 / (1 - 0.5 * cosine);
  const norm: number = Math.hypot(1, slope);
  const tolerance: number = 0.001;
  const particle = surface.particle(0, 0, 0);
  TestValidator.predicate("material point at 30 degrees", () =>
    vclose(particle, { x: -0.15, y: height, z: -0.2 }, 1e-12),
  );
  const sample = surface.at(-0.15, -0.2, 0);
  TestValidator.predicate(
    "Eulerian sample at displaced position",
    () =>
      nclose(sample.height, height, tolerance) &&
      vclose(
        sample.normal,
        { x: (0.6 * slope) / norm, y: 1 / norm, z: (0.8 * slope) / norm },
        tolerance,
      ) &&
      vclose(
        sample.velocity,
        { x: 0.3 * omega * cosine, y: 0.375 * omega, z: 0.4 * omega * cosine },
        tolerance,
      ),
  );
  const time: number = Math.PI / (6 * omega);
  const ground = surface.ground(time);
  const support = ground.sample!(0, 0);
  TestValidator.predicate(
    "bound ground at crest",
    () =>
      nclose(surface.crest, 0.75, 1e-12) &&
      nclose(ground.height(0, 0), 2.75, tolerance) &&
      nclose(support.height, 2.75, tolerance) &&
      support.normal !== null &&
      vclose(support.normal, { x: 0, y: 1, z: 0 }, tolerance),
  );
  const replay = surface.at(-0.15, -0.2, 0);
  TestValidator.predicate(
    "out-of-order read repeats deterministically",
    () =>
      replay.height === sample.height &&
      vclose(replay.normal, sample.normal, 0) &&
      vclose(replay.velocity, sample.velocity, 0),
  );

  const crossing = AutoMovieEngineWaterSurface.prepare({
    ...sea,
    waves: [
      { ...wave, direction: { x: 1, y: 0, z: 0 }, steepness: 0, phase: 0 },
      { ...wave, direction: { x: 0, y: 0, z: 1 }, steepness: 0, phase: 0 },
    ],
  });
  if (!crossing.success) throw new Error(crossing.fix);
  const heldTime: number = Math.PI / (2 * omega);
  const held = crossing.value.ground(heldTime);
  const cancelled = held.sample!(Math.PI / 2, (3 * Math.PI) / 2);
  TestValidator.predicate(
    "held opposing crests cancel at the crossed axes",
    () =>
      nclose(cancelled.height, sea.level, 1e-12) &&
      cancelled.normal !== null &&
      vclose(cancelled.normal, { x: 0, y: 1, z: 0 }, 1e-12),
  );
  const quadrature = crossing.value.at(Math.PI, Math.PI, heldTime);
  TestValidator.predicate(
    "held quadrature adds vertical particle rates",
    () =>
      nclose(held.height(Math.PI, Math.PI), sea.level, 1e-12) &&
      vclose(quadrature.velocity, { x: 0, y: 1.5 * omega, z: 0 }, 1e-12),
  );

  for (const extreme of [
    { ...wave, length: Math.PI / 2, amplitude: 2e307, steepness: 0, phase: 90 },
    { ...wave, length: Math.PI / 50, amplitude: 1e306, steepness: 0, phase: 90 },
  ]) {
    const single = AutoMovieEngineWaterSurface.prepare({
      ...sea,
      waves: [extreme],
    });
    const doubled = AutoMovieEngineWaterSurface.prepare({
      ...sea,
      waves: [extreme, extreme],
    });
    TestValidator.predicate(
      "coincident waves exceed the combined bound",
      () =>
        single.success &&
        !doubled.success &&
        doubled.type === "waves" &&
        doubled.axis === "waves[1]",
    );
  }

  const steep = AutoMovieEngineWaterSurface.prepare({
    ...sea,
    waves: [
      {
        ...wave,
        direction: { x: 1, y: 0, z: 0 },
        length: Math.PI / 16,
        amplitude: 5e306,
        steepness: 0.75,
        phase: 120,
      },
    ],
  });
  if (!steep.success) throw new Error(steep.fix);
  const steepNormal = steep.value.at((-0.75 * cosine) / 32, 0, 0).normal;
  TestValidator.predicate(
    "the normalized cross product stays finite and upward",
    () =>
      nclose(steepNormal.x, 1, 1e-12) &&
      steepNormal.y > 0 &&
      nclose(steepNormal.z, 0, 1e-12),
  );
  TestValidator.error("an overflowing live phase fails explicitly", () =>
    surface.at(0, 0, Number.MAX_VALUE),
  );

  const long = AutoMovieEngineWaterSurface.prepare({
    ...sea,
    waves: [
      {
        ...wave,
        length: 1e20,
        phase: 18,
        direction: { x: 1, y: 0, z: 0 },
      },
    ],
  });
  if (!long.success) throw new Error(long.fix);
  TestValidator.error("an inverse stalled above film resolution fails", () =>
    long.value.ground(0).height(0, 0),
  );

  const diagonal = AutoMovieEngineWaterSurface.prepare({
    ...sea,
    waves: [
      {
        ...wave,
        direction: { x: Number.MIN_VALUE, y: 0, z: Number.MIN_VALUE },
      },
    ],
  });
  if (!diagonal.success) throw new Error(diagonal.fix);
  const shift: number = -0.25 / Math.SQRT2;
  TestValidator.predicate(
    "subnormal direction keeps its diagonal bearing",
    () =>
      vclose(
        diagonal.value.particle(0, 0, 0),
        { x: shift, y: height, z: shift },
        1e-12,
      ),
  );

  for (const [waves, axis] of [
    [[], "waves"],
    [[{ ...wave, amplitude: 0 }], "waves[0].amplitude"],
    [[{ ...wave, length: 0 }], "waves[0].length"],
    [[{ ...wave, direction: { x: 0, y: 1, z: 0 } }], "waves[0].direction"],
    [[{ ...wave, phase: Infinity }], "waves[0].phase"],
    [
      [{ ...wave, length: Math.PI / 2, steepness: Number.MIN_VALUE }],
      "waves[0]",
    ],
    [[wave, wave], "waves[1].steepness"],
  ] satisfies [IAutoMovieWaterSurfaceGerstner.IWave[], string][]) {
    const rejected = AutoMovieEngineWaterSurface.prepare({ ...sea, waves });
    TestValidator.predicate(
      axis,
      () =>
        !rejected.success &&
        rejected.axis === axis &&
        rejected.type === (axis.endsWith(".steepness") ? "steepness" : "waves"),
    );
  }

  const spectrum: IAutoMovieWaterSurfaceSea = {
    type: "sea",
    seed: "wind",
    shortest: 2,
    level: 0,
    wind: { x: 4, y: 0, z: 0 },
  };
  const windSea = AutoMovieEngineWaterSurface.prepare(spectrum);
  const repeated = AutoMovieEngineWaterSurface.prepare({ ...spectrum });
  const other = AutoMovieEngineWaterSurface.prepare({
    ...spectrum,
    seed: "gust",
  });
  if (!windSea.success || !repeated.success || !other.success)
    throw new Error("The wind sea should admit this band.");
  const windy = windSea.value.at(2, -1, 3);
  TestValidator.predicate("the wind seed replays moving water", () =>
    Number.isFinite(windy.height) && windy.normal.y > 0 &&
    Math.abs(windy.height) <= windSea.value.crest &&
    windy.height === repeated.value.at(2, -1, 3).height &&
    windy.height !== other.value.at(2, -1, 3).height &&
    windy.height !== windSea.value.at(2, -1, 0).height,
  );
  for (const [params, axis] of [
    [{ level: Infinity }, "level"],
    [{ wind: { x: 0, y: 4, z: 0 } }, "wind"],
    [{ shortest: 0 }, "shortest"],
    [{ count: 1.5 }, "count"],
    [{ choppiness: 2 }, "choppiness"],
  ] satisfies [Partial<IAutoMovieWaterSurfaceSea>, string][]) {
    const rejected = AutoMovieEngineWaterSurface.prepare({
      ...spectrum,
      ...params,
    });
    TestValidator.predicate(
      axis,
      () =>
        !rejected.success &&
        rejected.axis === axis &&
        rejected.type === (axis === "choppiness" ? "steepness" : "spectrum"),
    );
  }
}
