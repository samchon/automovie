import assert from "node:assert/strict";

import type { IModelTrial } from "./IModelTrial";
import { compareModelTrials } from "./compareModelTrials";

/** Negative controls for the denominator of a speed comparison. */
export function verifyModelTrials(baseline: IModelTrial): void {
  const camera: IModelTrial = {
    ...baseline, stage: "capture", camera: "ortho/front/1", backend: "reference",
    contacts: ["pair/left/right"], detail: "left-eye/64",
  };
  const edits: Partial<IModelTrial>[] = [
    { detail: "left-eye/32" }, { contacts: [] }, { instances: camera.instances + 1 },
    { parts: camera.parts.slice(1) }, { cache: "restored" }, { camera: "ortho/front/2" },
    { backend: "other" }, { workers: camera.workers + 1 }, { stage: "decoding" },
    { diagnostics: ["warning"] }, { topology: "different" }, { witnesses: [] },
  ];
  for (const edit of edits)
    assert.ok(compareModelTrials(camera, { ...camera, ...edit }).includes(Object.keys(edit)[0]!));
  const missing: IModelTrial = { ...camera, camera: null };
  assert.deepEqual(compareModelTrials(missing, missing), ["baseline.view", "candidate.view"]);
  assert.deepEqual(compareModelTrials(baseline, { ...baseline, revision: "other" }), []);
}
