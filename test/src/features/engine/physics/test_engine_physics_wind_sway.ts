import { AutoMovieEngineAir, AutoMovieEngineWind } from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { nclose } from "../../internal/nclose";
import { vclose } from "../../internal/vclose";

/**
 * Pin the world-space branch bend under steady and seeded winds.
 *
 * Scenarios:
 * 1. Uniform crosswind loads a cylindrical branch with a fixed root.
 * 2. Parallel flow produces no transverse load.
 * 3. A seeded gust varies by time and replays in any order.
 * 4. A zero tip or critical damping is refused in preparation.
 * 5. Ground-level roots still bend in a field whose shear rises with height.
 * 6. A custom field samples the rest midpoint once and bends a tapered beam.
 *
 */
export function test_engine_physics_wind_sway(): void {
  const branch: AutoMovieEngineWind.IBranch = {
    base: { x: 3, y: 1, z: 2 },
    direction: { x: 0, y: 1, z: 0 },
    length: 2,
    radius: 0.1,
    tip: 0.1,
    stiffness: 1e7,
    density: 600,
    leaves: 0.4,
    damping: 0.2,
  };
  const sample = (
    mean: IAutoMovieVector3,
    seed?: string,
  ): ((t: number) => AutoMovieEngineWind.IBend) => {
    const field = AutoMovieEngineWind.prepare({
      mean,
      gusts: seed === undefined
        ? undefined
        : { intensity: 0.12, length: 4, seed },
    });
    if (!field.success) throw new Error(field.fix);
    const sway = AutoMovieEngineWind.sway(branch, field.value);
    if (!sway.success) throw new Error(sway.fix);
    return sway.value;
  };
  const mean: IAutoMovieVector3 = { x: 8, y: 0, z: 0 };
  const bend = sample(mean)(5);
  const rigidity: number = (branch.stiffness * Math.PI * 0.1 ** 4) / 4;
  const load: number = 0.5 * AutoMovieEngineAir.DENSITY * 8 ** 2 * 0.4;
  const slope: number = (load * 2 ** 3) / (6 * rigidity);
  const sag: number = (load * 2 ** 4) / (8 * rigidity);
  const stretch: number = Math.hypot(1, slope);
  TestValidator.predicate("uniform beam and right-handed bending axis", () =>
    vclose(bend.axis, { x: 0, y: 0, z: -1 }, 1e-12) &&
    vclose(bend.tip, { x: sag / stretch, y: -sag * (1 - 1 / stretch) / slope, z: 0 }, 1e-12) &&
    nclose(bend.angle(0), 0, 1e-12) &&
    nclose(bend.angle(0.5), Math.atan(slope * 7 / 8) * 180 / Math.PI, 1e-12) &&
    nclose(bend.angle(1), Math.atan(slope) * 180 / Math.PI, 1e-12),
  );
  const parallel = sample({ x: 0, y: 8, z: 0 })(1);
  TestValidator.predicate("axial flow leaves the beam straight", () =>
    vclose(parallel.tip, { x: 0, y: 0, z: 0 }, 1e-12) &&
    nclose(parallel.angle(1), 0, 1e-12),
  );
  const sheared = AutoMovieEngineWind.prepare({
    mean,
    shear: { height: 1, exponent: 0.2 },
  });
  if (!sheared.success) throw new Error(sheared.fix);
  const inShear = AutoMovieEngineWind.sway(
    { ...branch, base: { ...branch.base, y: 0 } },
    sheared.value,
  );
  TestValidator.predicate(
    "wind at the midpoint is the reference wind",
    inShear.success && vclose(inShear.value(5).tip, bend.tip, 1e-12),
  );
  let reads: number = 0;
  const tapered = AutoMovieEngineWind.sway(
    { ...branch, tip: 0.05 },
    {
      peak: 8,
      at: (point: IAutoMovieVector3, t: number): IAutoMovieVector3 => {
        ++reads;
        TestValidator.predicate(
          "custom wind samples the fixed centre of the branch at the requested time",
          nclose(t, 2, 1e-12) && vclose(point, { x: 3, y: 2, z: 2 }, 1e-12),
        );
        return mean;
      },
    },
  );
  if (!tapered.success) throw new Error(tapered.fix);
  const narrowTip = tapered.value(2);
  const taperLoad: number = (0.5 * AutoMovieEngineAir.DENSITY * 8 ** 2) * 0.35;
  const taperSlope: number = (taperLoad * 2 ** 3) / (3 * rigidity);
  // Integral of u³/(1-u/2) on [0,1] is 16 ln(2) - 32/3.
  const taperSag: number =
    (taperLoad * 2 ** 4 * (16 * Math.LN2 - 32 / 3)) / (2 * rigidity);
  TestValidator.predicate(
    "taper increases the static compliance",
    reads === 1 &&
      nclose(narrowTip.tip.x, taperSag / Math.hypot(1, taperSlope), 1e-12) &&
      nclose(narrowTip.angle(1), Math.atan(taperSlope) * 180 / Math.PI, 1e-12),
  );
  const moving = sample(mean, "breeze");
  const first = moving(2);
  const later = moving(9);
  TestValidator.predicate("phase and seed belong to the prepared wind", () =>
    !vclose(first.tip, later.tip, 1e-8) &&
    !vclose(first.tip, sample(mean, "wind")(2).tip, 1e-8) &&
    vclose(first.tip, sample(mean, "breeze")(2).tip, 1e-12) &&
    vclose(first.tip, moving(2).tip, 1e-12),
  );
  const still = {
    peak: 0,
    at: (): IAutoMovieVector3 => ({ x: 0, y: 0, z: 0 }),
  };
  const badTip = AutoMovieEngineWind.sway({ ...branch, tip: 0 }, still);
  const badDamping = AutoMovieEngineWind.sway({ ...branch, damping: 1 }, still);
  TestValidator.predicate("domain failures carry the branch axis", () =>
    !badTip.success && badTip.type === "branch" && badTip.axis === "branch.tip" &&
    !badDamping.success && badDamping.type === "branch" && badDamping.axis === "branch.damping",
  );
}
