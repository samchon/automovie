import { AutoMovieArchetypeUnderwear } from "@automovie/archetypes";
import { AutoMovieCompiler } from "@automovie/compiler";
import type {
  IAutoMovieDressing,
  IAutoMovieGarmentStretchFit,
  IAutoMovieGarmentStretchSet,
} from "@automovie/interface";
import assert from "node:assert/strict";

import { F_AVERAGE_PARAMETERS } from "./internal/F_AVERAGE_PARAMETERS";

/** Cut both garments to the same wearer's measured neutral surface. */
export function test_sdk_underwear_wear(): void {
  const compiler: AutoMovieCompiler = new AutoMovieCompiler();
  try {
    const dressing: IAutoMovieDressing = {
      type: "dressing",
      id: "underwear",
      location: { file: "test_sdk_underwear_wear.ts", line: 16, column: 5 },
      // On M_AVERAGE the default underarm drop puts the armhole below the
      // fullest chest. The Human suite checks that cut's range refusal.
      wearer: {
        type: "human",
        id: "wearer",
        location: { file: "internal/F_AVERAGE_PARAMETERS.ts", line: 8, column: 1 },
        parameters: F_AVERAGE_PARAMETERS,
        massKg: 61.95270373127933,
      },
      layers: [],
    };
    const taken = compiler.model.product(dressing, {
      type: "garmentMeasurements",
    });
    if (!taken.success) assert.fail(JSON.stringify(taken.errors));
    const set: IAutoMovieGarmentStretchSet = AutoMovieArchetypeUnderwear.draft(
      dressing.location,
      {
        fit: "close",
        measures: { ...taken.value.measures, waistToUnderbust: "block" },
        support: {
          // A knit of the garment tests, not a measured material. The close leg
          // opening is cut for 25 % stretch.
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
          clearance: 0.0008,
          stretch: 0.5,
          at: taken.value.waist,
        },
        segments: 8,
        allowance: 0,
        spacing: 0.02,
      },
      { bottom: "boxerBriefs", top: "bra", color: "#3D454B" },
    );
    const fit = compiler.model.product({
      ...dressing,
      // Measure the relaxed wearer, then open both legs for fitting.
      stance: [
        { bone: "leftUpperLeg", abduction: 10, flexion: null, twist: null },
        { bone: "rightUpperLeg", abduction: 10, flexion: null, twist: null },
      ],
      layers: set.layers.map((
        { name, garment, color, support },
      ): IAutoMovieDressing.ILayer => ({
        id: name,
        location: dressing.location,
        garment,
        color,
        ...support,
      })),
      coverage: set.coverage,
    }, { type: "dressed", pose: {} });
    if (!fit.success) assert.fail(JSON.stringify(fit.errors));
    assert.deepEqual(
      fit.value.layers.map(({ id }) => id),
      ["boxerBriefs", "bra"],
    );
    const report: IAutoMovieGarmentStretchFit.IReport | null = fit.value.report;
    assert.ok(report?.success, JSON.stringify(report));
    for (const name of ["chest", "pelvis"]) {
      const region: IAutoMovieGarmentStretchFit.IRegion | undefined =
        report.regions.find((one) => one.name === name);
      assert.ok(region, name);
      assert.ok(region.required > 0, name);
      assert.equal(region.uncovered, 0, name);
      assert.equal(region.unresolved, 0, name);
      assert.equal(region.reason, null, name);
    }
  } finally {
    compiler.close();
  }
}
