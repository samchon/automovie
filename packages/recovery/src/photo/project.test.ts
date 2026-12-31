import assert from "node:assert/strict";
import { test } from "vitest";

import { requireRecoveryValue } from "../internal/test/requireRecoveryValue";
import { AutoMovieRecoveryHumanPhoto } from "./AutoMovieRecoveryHumanPhoto";

const view: AutoMovieRecoveryHumanPhoto.IProjectionView = {
  width: 10, height: 8,
  pose: { rotation: [1, 0, 0, 0, -1, 0, 0, 0, -1], translation: [0, 0, 4] },
  camera: {
    type: "pinhole", calibration: "supplied-intrinsics", distortion: "caller-corrected",
    focalPx: [8, 4], principalPointPx: [5, 4], skewPx: 2, uncertaintyPx: null,
  },
  visible: new Map([
    ["a", { pixel: [5, 4], confidence: null }],
    ["b", { pixel: [6, 3], confidence: 0 }],
  ]),
};

test("keeps the same observed sites at unequal depths and never treats confidence as a weight", () => {
  const candidate: AutoMovieRecoveryHumanPhoto.IProjectionCandidate = { visible: new Map([["a", [0, 0, 0]], ["b", [1, 1, 2]]]) };
  const result = requireRecoveryValue(AutoMovieRecoveryHumanPhoto.project(view, candidate));
  // The second site has ray (1/2,-1/2), where skew removes one pixel from x.
  assert.deepEqual(result.sites.get("b")?.pixel, [8, 2]);
  assert.equal(result.sites.get("b")?.confidence, 0);
  assert.equal(result.sites.get("a")?.confidence, null);
  assert.ok(result.rmsPx !== null && Math.abs(result.rmsPx - Math.sqrt(2.5)) < 1e-14);
  assert.equal(result.iou, null);
  for (const point of [undefined, [1, 1, 4], [0, 0, 5], [2, 0, 3]] as const) {
    const visible = new Map(candidate.visible);
    if (point) visible.set("b", point);
    else visible.delete("b");
    const { success, value } = AutoMovieRecoveryHumanPhoto.project(view, { visible });
    assert.ok(!success);
    // The first site stays exact whatever happens to the second.
    assert.equal(value?.sites.get("a")?.errorPx, 0);
    // Only a point that leaves the picture still has a pixel.
    assert.equal(value?.sites.has("b"), point !== undefined && point[2] < 4);
  }
  assert.ok(!AutoMovieRecoveryHumanPhoto.project({ ...view, camera: { ...view.camera, focalPx: [0, 10] } }, candidate).success);
  assert.ok(!AutoMovieRecoveryHumanPhoto.project({ ...view, pose: { ...view.pose, rotation: [1, 0, 0, 0, 1, 0, 0, 0, -1] } }, candidate).success);
});

test("preserves detector confidence without changing unweighted projection errors or IoU", () => {
  const candidate: AutoMovieRecoveryHumanPhoto.IProjectionCandidate = { visible: new Map([["a", [0, 0, 0]], ["b", [1, 1, 2]]]) };
  const mask = new Uint8Array(80).fill(0);
  mask[0] = 1;
  const scores = [null, 0, 0.25, 1].map((confidence: number | null): AutoMovieRecoveryHumanPhoto.IProjection => {
    const visible = new Map<string, AutoMovieRecoveryHumanPhoto.IVisibleSite>([
      ["a", { pixel: [5, 4], confidence }],
      ["b", { pixel: [6, 3], confidence }],
    ]);
    const result = requireRecoveryValue(AutoMovieRecoveryHumanPhoto.project({ ...view, visible, mask }, { visible: candidate.visible, mask }));
    assert.equal(result.sites.get("a")?.confidence, confidence);
    assert.equal(result.sites.get("b")?.confidence, confidence);
    return result;
  });
  for (const score of scores) {
    assert.equal(score.sites.get("a")?.errorPx, scores[0]!.sites.get("a")?.errorPx);
    assert.equal(score.sites.get("b")?.errorPx, scores[0]!.sites.get("b")?.errorPx);
    assert.equal(score.rmsPx, scores[0]!.rmsPx);
    assert.equal(score.iou, scores[0]!.iou);
  }
});

test("only an observed occlusion can exclude a pixel and empty support supplies no score", () => {
  const visible = new Map<string, never>();
  const mask = new Uint8Array(80).fill(255);
  const rendered = new Uint8Array(80);
  const empty = requireRecoveryValue(AutoMovieRecoveryHumanPhoto.project({ ...view, visible, mask }, { visible, mask: rendered }));
  assert.equal(empty.iou, null);
  assert.equal(empty.rmsPx, null);
  mask.set([0, 1, 1, 0]);
  rendered.set([0, 0, 1, 1, 1]);
  const support = { ...view, visible, mask };
  const score = requireRecoveryValue(AutoMovieRecoveryHumanPhoto.project(support, { visible, mask: rendered }));
  assert.equal(score.validPixels, 4);
  assert.equal(score.intersection, 1);
  assert.equal(score.union, 3);
  assert.equal(score.iou, 1 / 3);
  const single = AutoMovieRecoveryHumanPhoto.project(support, { visible });
  assert.ok(!single.success);
  assert.equal(single.value?.iou, null);
  rendered[1] = 255;
  assert.ok(!AutoMovieRecoveryHumanPhoto.project(support, { visible, mask: rendered }).success);
});
