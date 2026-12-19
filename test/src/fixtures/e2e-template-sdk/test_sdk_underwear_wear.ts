import { AutoMovieArchetypeUnderwear } from "@automovie/archetypes";
import {
  AutoMovieHumanBodyLaw,
  AutoMovieHumanGarmentWearer,
  AutoMovieHumanPreparedSkin,
} from "@automovie/human";
import type {
  IAutoMovieGarmentStretchFit,
  IAutoMovieHumanPreparedSkin,
} from "@automovie/interface";
import assert from "node:assert/strict";

import { M_AVERAGE } from "../../internal/people/M_AVERAGE";

/**
 * Dress a defined person in boxer briefs and a bra cut to their own measures,
 * and find the chest and the pelvis covered on the neutral skin.
 */
export async function test_sdk_underwear_wear(): Promise<void> {
  const body: ReturnType<typeof AutoMovieHumanBodyLaw.define> =
    AutoMovieHumanBodyLaw.define(M_AVERAGE.params);
  if (!body.success) assert.fail(JSON.stringify(body.errors));
  const { mesh, frames, options } = AutoMovieHumanPreparedSkin.bodyInputs(
    body.value,
    "master",
  );
  const skin: IAutoMovieHumanPreparedSkin = AutoMovieHumanPreparedSkin.prepare(
    mesh,
    frames,
    options,
  );

  const binding: ReturnType<typeof AutoMovieHumanGarmentWearer.prepare> =
    AutoMovieHumanGarmentWearer.prepare(skin);
  if (!binding.success) assert.fail(JSON.stringify(binding.errors));
  const taken = binding.value.measure();
  if (!taken.success) assert.fail(JSON.stringify(taken.errors));
  const fit: ReturnType<typeof AutoMovieArchetypeUnderwear.preparePose> =
    AutoMovieArchetypeUnderwear.preparePose(
      binding.value.neutral,
      {
        measures: taken.value.measures,
        support: {
          // A knit of the garment tests, not a measured material. The legs of
          // the boxer briefs are cut for 40 % stretch.
          fabric: {
            id: "knit",
            density: 0.2,
            thickness: 0.001,
            warp: 80,
            weft: 40,
            shear: 5,
            bending: 0.002,
            damping: 0,
          },
          clearance: 0.002,
          stretch: 0.5,
          at: taken.value.waist,
        },
        segments: 8,
        allowance: 0,
        spacing: 0.03,
      },
      { bottom: "boxerBriefs", top: "bra", color: "#3D454B" },
    );
  if (!fit.success) assert.fail(JSON.stringify(fit.errors));
  assert.deepEqual(
    fit.value.layers.map(({ name }) => name),
    ["boxerBriefs", "bra"],
  );

  const layers: Float32Array[] = fit.value.layers.map(
    ({ positions }: IAutoMovieGarmentStretchFit.ILayer): Float32Array =>
      new Float32Array(positions.length),
  );
  const report: IAutoMovieGarmentStretchFit.IReport = fit.value.update(
    binding.value.neutral.positions,
    layers,
  );
  assert.ok(report.success, JSON.stringify(report));
  for (const name of ["chest", "pelvis"]) {
    const region: IAutoMovieGarmentStretchFit.IRegion | undefined =
      report.regions.find((one) => one.name === name);
    assert.ok(region, name);
    assert.ok(region.required > 0, name);
    assert.equal(region.uncovered, 0, name);
    assert.equal(region.unresolved, 0, name);
    assert.equal(region.reason, null, name);
  }
}
