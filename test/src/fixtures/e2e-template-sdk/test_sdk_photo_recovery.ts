import * as human from "@automovie/human";
import { AutoMovieRecoveryHumanPhoto as Photo, fit, loadFaceFit } from "@automovie/recovery/photo";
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
}
