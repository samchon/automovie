import { nclose } from "@automovie/config";
import { AutoMovieHumanParameters } from "@automovie/human";
import {
  AutoMovieRecoveryHumanPhoto as HumanPhoto,
  AutoMovieRecoveryPhoto as Photo,
} from "@automovie/recovery";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";

import { F_AVERAGE_PARAMETERS } from "../../fixtures/e2e-template-sdk/internal/F_AVERAGE_PARAMETERS";
import { M_AVERAGE } from "../../internal/people/M_AVERAGE";
import type { IRegeneration } from "./IRegeneration";
import { checkAssembledWaist } from "./checkAssembledWaist";
import { checkEditedExport } from "./checkEditedExport";
import { checkObliqueProjection } from "./checkObliqueProjection";
import { checkPolygonExport } from "./checkPolygonExport";
import { checkPolygonMarks } from "./checkPolygonMarks";
import { createRecoveryPortrait } from "./createRecoveryPortrait";
import { regenerateHuman } from "./regenerateHuman";

/** A fresh Node process receives neither the observations nor the parent geometry. */
export async function test_e2e_recovery_regeneration(): Promise<void> {
  const { input, originals, views } = fitSubjects();
  const saved = execFileSync(
    process.execPath,
    [require.resolve("./saveRecoveryIdentities")],
    {
      input,
      encoding: "utf8",
    },
  );
  const identities: string[] = JSON.parse(saved);
  assert.equal(identities.length, originals.length);
  for (const [index, identity] of identities.entries()) {
    const document: { schema: number; parameters: IRegeneration["parameters"] } = JSON.parse(
      identity,
    );
    assert.deepEqual(
      new Set(Object.keys(document)),
      new Set(["parameters", "schema"]),
    );
    assert.deepEqual(document.parameters, originals[index]!.parameters);
  }
  const restored: IRegeneration[] = JSON.parse(
    execFileSync(process.execPath, [require.resolve("./regenerateHuman")], {
      input: saved,
      encoding: "utf8",
      maxBuffer: 16 * 1024 * 1024,
    }),
  );
  assert.equal(restored.length, originals.length);
  for (const [index, original] of originals.entries()) {
    const { parameters, joints, parts } = restored[index]!;
    assert.deepEqual(parameters, original.parameters);
    const { anatomy } = parameters.body;
    if (index === 0) {
      // Front and profile scales are 2 and 4 mm/px respectively.
      for (const [field, millimetres] of [
        ["stature", 1600],
        ["chestBreadth", 360],
        ["chestDepth", 240],
        ["waistHeight", 1000],
        ["waistBreadth", 280],
        ["waistDepth", 200],
      ] as const)
        assert.ok(nclose(anatomy[field]!, millimetres, 1e-9), field);
      checkPolygonMarks(restored[index]!);
      await checkPolygonExport(restored[index]!);
      checkAssembledWaist(parameters, views);
    } else {
      assert.equal(anatomy.stature, undefined);
      assert.equal(anatomy.chestBreadth, undefined);
      assert.equal(anatomy.chestDepth, undefined);
      assert.equal(anatomy.waistHeight, undefined);
      assert.equal(anatomy.waistBreadth, undefined);
      assert.equal(anatomy.waistDepth, undefined);
    }
    assert.ok(nclose(parameters.head.mandibularWidth, 104, 0));
    const eyes = parameters.head.face.eyePair;
    assert.ok(nclose(eyes.left.palpebralFissureHeight, 7.5, 1e-9));
    assert.ok(nclose(eyes.right.palpebralFissureHeight, 6, 1e-9));
    compare(joints, original.joints, "bind");
    checkObliqueProjection(original.joints, joints);
    assert.deepEqual(Object.keys(parts), Object.keys(original.parts));
    for (const [id, vertices] of Object.entries(original.parts))
      compare(parts[id]!, vertices, id);
  }
  await checkEditedExport(
    restored[0]!.parameters.body.anatomy.chestBreadth!,
    restored[0]!.spineHeight,
  );
}

/** Keep only the public proposals for the child. The original mesh stays in the parent. */
function fitSubjects() {
  const face: Photo.IPhotoFace = createRecoveryPortrait();
  const head = {
    ...M_AVERAGE.params.head,
    faceWidth: 140,
    mandibularWidth: 104,
  };
  const baseline: HumanPhoto.IBaseline = {
    head,
    sex: "female",
    extremities: F_AVERAGE_PARAMETERS.extremities,
  };
  const request: Photo.IPhotoFitRequest = {
    baseline,
    portrait: { index: 0, region: face.region },
    views: [
      {
        type: "front",
        face,
        marks: {
          levels: { floor: 900, stature: 100, waistHeight: 400 },
          spans: {
            chestBreadth: { left: 410, right: 590, y: 320 },
            waistBreadth: { left: 430, right: 570, y: 400 },
          },
        },
      },
      {
        type: "side",
        face: null,
        marks: {
          levels: { floor: 500, stature: 100 },
          spans: {
            chestDepth: { left: 220, right: 280, y: 210 },
            waistDepth: { left: 225, right: 275, y: 250 },
          },
        },
      },
    ],
  };
  const proposals: HumanPhoto.IProposal[] = [];
  const originals: IRegeneration[] = [];
  for (const stature of [1600, undefined]) {
    const fit = Photo.fit({ ...request, stature });
    if (!fit.success) assert.fail(JSON.stringify(fit.errors));
    const { parameters, measurement, faceFindings } = fit.value;
    assert.equal(
      faceFindings?.scale?.type,
      stature === undefined ? "assumed" : "measured",
    );
    assert.ok(
      faceFindings?.omissions.some(
        ({ field, reason }) => field === "mandibularWidth" && reason === "landmarks",
      ),
    );
    if (stature === undefined) {
      for (
        const [name, ratio] of
        [
          ["chestBreadth", 0.225],
          ["chestDepth", 0.15],
        ] as const
      ) {
        const span = measurement.fields.find(({ field }) => field === name);
        assert.ok(
          span?.type === "relative" && nclose(span.ratios[0]!.ratio, ratio, 1e-12),
        );
      }
    }
    proposals.push({
      baseline: { ...baseline, head: parameters.head },
      measurement,
    });
    const admission = AutoMovieHumanParameters.admit(parameters);
    if (!admission.success) assert.fail(JSON.stringify(admission.errors));
    originals.push(regenerateHuman(admission.value));
  }
  // Trial statures stay outside the saved observations. A 5% or 10%
  // increase changes the physical waist but cannot change its fraction
  // of a standing height in either orthographic view.
  for (const stature of [1680, 1760]) {
    const trial = Photo.fit({ ...request, stature });
    if (!trial.success) assert.fail(JSON.stringify(trial.errors));
    const admitted = AutoMovieHumanParameters.admit(trial.value.parameters);
    if (!admitted.success) assert.fail(JSON.stringify(admitted.errors));
    const regenerated: IRegeneration = regenerateHuman(admitted.value);
    checkPolygonMarks(regenerated);
    const comparison = Photo.compareMarks(
      request.views,
      regenerated.parameters.body.anatomy,
    );
    if (!comparison.success) assert.fail(JSON.stringify(comparison.errors));
    const waist = comparison.value.filter(
      ({ field }) => field === "waistBreadth" || field === "waistDepth",
    );
    assert.deepEqual(
      waist.map(({ observed }) => observed),
      [140, 50],
    );
    for (const row of waist) {
      assert.equal(row.scale, "relative");
      assert.ok(Math.abs(row.residual) < 1e-9);
      assert.ok(row.rowResidual !== null && Math.abs(row.rowResidual) < 1e-9);
    }
  }
  return { input: JSON.stringify(proposals), originals, views: request.views };
}

/** Compare metre coordinates within one micrometre, allowing Float32 mesh rounding. */
function compare(actual: number[], expected: number[], label: string): void {
  assert.equal(actual.length, expected.length, label);
  assert.ok(expected.length > 0, label);
  for (let i = 0; i < expected.length; ++i)
    assert.ok(nclose(actual[i]!, expected[i]!, 1e-6), `${label} coordinate ${i}`);
}
