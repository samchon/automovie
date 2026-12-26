import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { constants, gzipSync } from "node:zlib";

import { BODY_FIT_DESCRIPTION } from "../src/internal/photo-runtime/photo-fit/BODY_FIT_DESCRIPTION";
import type { IPhotoFit } from "../src/internal/photo-runtime/photo-fit/IPhotoFit";
import { PHOTO_FIT_LEVELS } from "../src/internal/photo-runtime/photo-fit/PHOTO_FIT_LEVELS";
import { PHOTO_FIT_VERSION } from "../src/internal/photo-runtime/photo-fit/PHOTO_FIT_VERSION";
import { decodeFaceFit } from "../src/internal/photo-runtime/face-fit/faceModel";
import { FACE_FIT_FILE } from "../src/internal/photo-runtime/face-fit/FACE_FIT_FILE";
import { BODY_CONTROL_DESIGN } from "../src/internal/photo-training/BODY_CONTROL_DESIGN";
import { HM08_FACE_DESIGN } from "../src/internal/photo-training/HM08_FACE_DESIGN";
import type { IFaceSample } from "../src/internal/photo-training/IFaceSample";
import { prepareFaceSampler } from "../src/internal/photo-training/prepareFaceSampler";
import { evaluateFaceFit } from "../src/internal/photo-training/evaluateFaceFit";
import { trainFaceFit } from "../src/internal/photo-training/trainFaceFit";
import { decodePhotoFit } from "../src/internal/photo-runtime/photo-fit/decodePhotoFit";
import { predictPhotoModel, trainPhotoModel } from "../src/internal/photo-runtime/photo-fit/tensor";
import { preparePhotoPredictor } from "../src/internal/photo-runtime/photo-fit/tensor/preparePhotoPredictor";
import { HM08_BODY_DESIGN } from "../src/internal/photo-training/mpfb/HM08_BODY_DESIGN";
import { loadMpfb } from "../src/internal/photo-training/mpfb/loadMpfb";
import { measureMpfb } from "../src/internal/photo-training/measureMpfb";
import { samplePhotoControls } from "../src/internal/photo-training/samplePhotoControls";

async function main(): Promise<void> {
  const [root, output, stage] = process.argv.slice(2);
  if (!root || !output || (stage !== "preview" && stage !== "release"))
    throw new Error("Supply the CC0 HM08 asset directory, output directory and preview or release.");
  const samples = samplePhotoControls(BODY_CONTROL_DESIGN);
  // Publication channel and sample count are independent. Only the smoke
  // branch uses a subset. Release always uses the entire design.
  const smoke = stage === "preview" && process.env.SAMPLE_SET === "smoke";
  const training = smoke ? samples.training.slice(0, 128) : samples.training;
  const validation = smoke ? samples.validation.slice(0, 32) : samples.validation;
  const boundary = smoke
    ? samples.boundary.filter((_, i) => i < 64 && (i % 8 === 0 || i % 8 === 7))
    : samples.boundary;

  // Future Human calibration: generate meshes from AutoMovie Human's editable
  // physical measurements once its detailed skin supports multiple bodies.
  // Remeasure each realized mesh against the requested landmarks before using
  // its labels. Keep these camera-independent sections and the held-out split,
  // then version the physical outputs separately from MPFB's unitless sliders.
  const body = await loadMpfb(root, HM08_BODY_DESIGN);
  const sampler = await prepareFaceSampler(root, body, HM08_FACE_DESIGN);
  function profiles(rows: number[][], partition: "training" | "validation" | "boundary") {
    const sample = sampler(partition);
    const faces: IFaceSample[] = [];
    const widths = rows.map((controls, index) => {
      const mesh = body.mesh(controls);
      const profile = measureMpfb(mesh, body.faces, PHOTO_FIT_LEVELS);
      faces.push(sample(mesh, index));
      return profile;
    });
    return { widths, faces };
  }
  console.time("Fit synthetic profiles");
  const train = profiles(training, "training");
  const validate = profiles(validation, "validation");
  const stress = profiles(boundary, "boundary");
  const model = await trainPhotoModel(train.widths, training, BODY_FIT_DESCRIPTION.controls);
  // The predictor reads only which view sets it will be tested with.
  const { controls, views, penalty } = BODY_FIT_DESCRIPTION;
  const tested: string[][] = [views.slice(0, 1), views.slice()];
  const predict = preparePhotoPredictor({
    controls, views, penalty, levels: PHOTO_FIT_LEVELS, model,
    errors: tested.map((names: string[]) => ({ views: names, values: controls.map((): number => 0) })),
  });
  const inputs = validate.widths;
  const front = inputs.map(row => row.map((x, i) => i < PHOTO_FIT_LEVELS.length ? x : null));
  const baseline: number[] = mae(validation, validation.map(() => model.intercept));
  const paired: number[] = mae(validation, await predict(inputs));
  const single: number[] = mae(validation, await predict(front));
  const fit: IPhotoFit = {
    controls, views, penalty, levels: PHOTO_FIT_LEVELS, model,
    errors: [{ views: tested[0]!, values: single }, { views: tested[1]!, values: paired }],
  };
  const result = {
    version: PHOTO_FIT_VERSION, stage, ...fit,
    source: process.env.GITHUB_SHA,
    assets: process.env.MPFB_REVISION,
    counts: [training.length, validation.length, boundary.length],
    baseline,
    boundary: mae(boundary, await predict(stress.widths)),
  };
  console.timeEnd("Fit synthetic profiles");
  const { model: coefficients, ...report } = result;
  console.log(JSON.stringify(report, null, 2));
  if (paired.reduce(sum) >= baseline.reduce(sum) || single.reduce(sum) >= baseline.reduce(sum))
    throw new Error("The fit must improve on the training mean for both view sets.");
  await mkdir(output, { recursive: true });
  const file = path.join(output, `body-v${PHOTO_FIT_VERSION}.json.gz`);
  const json = JSON.stringify(result);
  const compressed = gzipSync(json, { level: constants.Z_BEST_COMPRESSION });
  console.log(`Coefficient bytes: ${Buffer.byteLength(json)} JSON, ${compressed.length} gzip`);
  await writeFile(file, compressed);
  const restored = await decodePhotoFit(new Uint8Array(await readFile(file)).buffer, stage);
  if (JSON.stringify(restored.model) !== JSON.stringify(coefficients) ||
      JSON.stringify(mae(validation, await predictPhotoModel(restored, inputs))) !== JSON.stringify(paired))
    throw new Error("Published coefficients changed the held-out predictions.");

  const face = await trainFaceFit(train.faces, validate.faces, stress.faces, HM08_FACE_DESIGN);
  const { heldOut, calibration } = face.report;
  console.log("Face synthetic MAE in mm", JSON.stringify({
    axes: face.axes, enabled: face.model.enabled, ...face.report,
  }, null, 2));
  if (!(heldOut.fitted.reduce(sum) < heldOut.projected.reduce(sum)) ||
      !heldOut.fitted.every((error: number, axis: number): boolean =>
      !face.model.enabled[axis] || (heldOut.applied[axis] > 0 && error < heldOut.projected[axis])))
    throw new Error("Each enabled face correction must improve on projection on the reserved synthetic faces.");
  const faceJson = JSON.stringify({ stage, ...face, source: result.source, assets: result.assets });
  const faceGzip = gzipSync(faceJson, { level: constants.Z_BEST_COMPRESSION });
  console.log(`Face coefficient bytes: ${Buffer.byteLength(faceJson)} JSON, ${faceGzip.length} gzip`);
  const faceFile = path.join(output, FACE_FIT_FILE);
  await writeFile(faceFile, faceGzip);
  const decoded = await decodeFaceFit(new Uint8Array(await readFile(faceFile)).buffer, stage);
  if (JSON.stringify(decoded) !== JSON.stringify({ inputs: face.inputs, axes: face.axes, ...face.model }) ||
      JSON.stringify(evaluateFaceFit(decoded, validate.faces.slice(calibration.count))) !== JSON.stringify(heldOut))
    throw new Error("Published facial coefficients changed the held-out predictions.");
}

function sum(a: number, b: number): number {
  return a + b;
}

function mae(targets: number[][], predicted: (number[] | null)[]): number[] {
  return targets[0].map((_, axis) => targets.reduce((total, row, i) => {
    const value = predicted[i]?.[axis];
    if (value === undefined || !(value >= 0 && value <= 1))
      throw new Error(`Invalid synthetic prediction at row ${i}, axis ${axis}.`);
    return total + Math.abs(value - row[axis]);
  }, 0) / targets.length);
}

main().catch((error: unknown) => {
  console.error(error);
  process.exitCode = 1;
});
