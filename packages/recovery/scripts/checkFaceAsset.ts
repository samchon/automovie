import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import path from "node:path";
import { gunzipSync } from "node:zlib";

import { FACE_FIT_PIN } from "../src/internal/photo-runtime/face-fit/FACE_FIT_PIN";
import { verifyPhotoModelFile } from "../src/internal/photo-runtime/photo-model/verifyPhotoModelFile";
import { BODY_CONTROL_DESIGN } from "../src/internal/photo-training/BODY_CONTROL_DESIGN";
import { HM08_FACE_DESIGN } from "../src/internal/photo-training/HM08_FACE_DESIGN";
import type { IFaceSample } from "../src/internal/photo-training/IFaceSample";
import { trainFaceFit } from "../src/internal/photo-training/trainFaceFit";
import { FACE_TRAINING_REVISION } from "../src/internal/photo-install/FACE_TRAINING_REVISION";
import { faceModelSource } from "../src/internal/photo-install/faceModelSource";
import { HM08_BODY_DESIGN } from "../src/internal/photo-training/mpfb/HM08_BODY_DESIGN";
import { loadMpfb } from "../src/internal/photo-training/mpfb/loadMpfb";
import { prepareFaceSampler } from "../src/internal/photo-training/prepareFaceSampler";
import { samplePhotoControls } from "../src/internal/photo-training/samplePhotoControls";

/** Replay the full synthetic design without publishing or replacing the shipped file. */
async function main(): Promise<void> {
  const root: string | undefined = process.argv[2];
  assert.ok(root, "Supply the pinned CC0 HM08 asset directory.");
  const source = faceModelSource(path.resolve("src/internal/photo-install"));
  assert.ok(source.read);
  const bytes: ArrayBuffer = source.read();
  assert.ok(await verifyPhotoModelFile(FACE_FIT_PIN, bytes));
  const body = await loadMpfb(root, HM08_BODY_DESIGN);
  const sampler = await prepareFaceSampler(root, body, HM08_FACE_DESIGN);
  const controls = samplePhotoControls(BODY_CONTROL_DESIGN);
  function partition(key: keyof typeof controls): IFaceSample[] {
    const sample = sampler(key);
    return controls[key].map((row, index) => sample(body.mesh(row), index));
  }
  const trained = await trainFaceFit(
    partition("training"), partition("validation"), partition("boundary"), HM08_FACE_DESIGN,
  );
  // Compare every decoded weight and score. Gzip metadata varies by platform.
  const document: unknown = JSON.parse(gunzipSync(new Uint8Array(bytes)).toString("utf8"));
  assert.deepEqual(document, {
    stage: "preview", ...trained,
    source: FACE_TRAINING_REVISION,
    assets: execFileSync("git", ["-C", root, "rev-parse", "HEAD"], { encoding: "utf8" }).trim(),
  });
  console.log("Reproduced the pinned face projection", FACE_FIT_PIN.sha256, trained.report);
}

main().catch((error: unknown): void => {
  console.error(error);
  process.exitCode = 1;
});
