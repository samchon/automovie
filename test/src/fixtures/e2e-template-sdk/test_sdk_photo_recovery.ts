import * as human from "@automovie/human";
import {
  AutoMovieRecoveryHumanPhoto as Photo,
  AutoMovieRecoveryPhotoCalibration as Calibration,
  fit,
  loadFaceFit,
} from "@automovie/recovery/photo";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { createRequire } from "node:module";
import path from "node:path";

import { M_AVERAGE } from "../../internal/people/M_AVERAGE";

/** Exercise the installed photo subpath, its packaged gzip and the production's Human module. */
export async function test_sdk_photo_recovery(): Promise<void> {
  const load: NodeJS.Require = createRequire(path.resolve("package.json"));
  const directory: string = path.dirname(load.resolve("@automovie/recovery/package.json"));
  const projection = await loadFaceFit(async (name: string): Promise<ArrayBuffer> => {
    const file: Buffer = await readFile(path.join(directory, "lib", "photo-assets", name));
    return new Uint8Array(file).buffer;
  });
  assert.ok(projection.enabled.some(Boolean));
  const baseline: Photo.IBaseline = { head: M_AVERAGE.params.head, sex: "male" };
  const fitted = fit({
    baseline,
    stature: 1750,
    views: [{
      type: "front", face: null,
      marks: {
        levels: { floor: 925, stature: 50, waistHeight: 400 },
        spans: { waistBreadth: { y: 400, left: 220, right: 370 } },
      },
    }],
  });
  if (!fitted.success) assert.fail(JSON.stringify(fitted.errors));
  const result = Photo.resolve<human.AutoMovieHumanParameters.IBodyEstimate>({
    baseline, measurement: fitted.value.measurement, prior: { type: "mass", ageYears: 32, massKg: 78 },
  }, human);
  if (!result.success) assert.fail(JSON.stringify(result.errors));
  const { author, estimate } = result.value;
  assert.ok(author?.identity && estimate?.identity);
  assert.equal(author.parameters.body.anatomy.waistHeight, 1050);
  assert.equal(author.parameters.body.anatomy.waistBreadth, 300);
  assert.ok(estimate.inferred.length > 0);
  for (const item of estimate.inferred)
    assert.ok(!Object.hasOwn(author.parameters.body.anatomy, item.key));
  const restored = human.AutoMovieHumanParameters.replay(author.identity, estimate.identity);
  if (!restored.success) assert.fail(JSON.stringify(restored.errors));
  assert.deepEqual(restored.value.parameters, result.value.parameters);

  // A second calibrated view at 400 px/m has three independent scene
  // markers. Withhold both caliper ends from the camera registration.
  const view: Calibration.IChart = {
    width: 640, height: 800,
    camera: {
      type: "pinhole", calibration: "supplied-intrinsics", distortion: "caller-corrected",
      focalPx: [800, 800], principalPointPx: [320, 400], skewPx: 0, uncertaintyPx: null,
    },
  };
  const registered = Calibration.locate({
    view, rotation: [1, 0, 0, 0, -1, 0, 0, 0, -1],
    anchors: [{ site: [0, 0, 0], pixel: [320, 740] }, { site: [0, 1, 0], pixel: [320, 340] }],
    validation: { site: [0.25, 0.5, 0], pixel: [420, 540] },
    suppliedDistance: { type: "registered-distance", distanceM: 1, uncertaintyM: 0, revision: "fixture" },
    minimumRatio: 0.01, tolerancePx: 1e-9, budget: { maxLinearEntries: 10, maxSingularSweeps: 32 },
  });
  if (!registered.success) assert.fail(JSON.stringify(registered.errors));
  const h: number = restored.value.measures.waistHeight / 1000;
  const r: number = restored.value.measures.waistBreadth / 2000;
  const score = Photo.project({
    ...view, pose: registered.value.pose,
    visible: new Map([
      ["left", { pixel: [260, 320], confidence: null }],
      ["right", { pixel: [380, 320], confidence: null }],
    ]),
  }, { visible: new Map([["left", [-r, h, 0] as const], ["right", [r, h, 0] as const]]) });
  if (!score.success) assert.fail(JSON.stringify(score.errors));
  assert.ok(score.value.rmsPx !== null && score.value.rmsPx < 1e-9);
}
