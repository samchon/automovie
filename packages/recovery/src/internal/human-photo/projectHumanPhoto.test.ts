import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieRecoveryHumanPhoto } from "../../index";

describe("AutoMovieRecoveryHumanPhoto.project", (): void => {
  const identity: [
    number, number, number,
    number, number, number,
    number, number, number,
  ] = [1, 0, 0, 0, 1, 0, 0, 0, 1];

  function baseView(
    visible: ReadonlyMap<string, AutoMovieRecoveryHumanPhoto.IVisibleSite> = new Map([
      ["hip", { pixel: [50, 50], confidence: 0.9 }],
    ]),
  ): AutoMovieRecoveryHumanPhoto.IProjectionView {
    return {
      width: 100,
      height: 100,
      camera: {
        type: "pinhole",
        calibration: "supplied-intrinsics",
        distortion: "caller-corrected",
        focalPx: [100, 100],
        principalPointPx: [50, 50],
        skewPx: 0,
        uncertaintyPx: 1,
      },
      pose: {
        rotation: identity,
        translation: [0, 0, 2],
      },
      visible,
    };
  }

  test("scores a finite visible projection cleanly", (): void => {
    const result = AutoMovieRecoveryHumanPhoto.project(baseView(), {
      visible: new Map([["hip", [0, 0, 0]]]),
    });
    assert.ok(result.success);
    assert.equal(result.value.rmsPx, 0);
    assert.deepEqual(result.value.sites.get("hip"), {
      pixel: [50, 50],
      errorPx: 0,
      confidence: 0.9,
    });
  });

  test("refuses NaN and nonfinite pixels, confidence scores, candidate points, and pose translations", (): void => {
    const nanPixel = AutoMovieRecoveryHumanPhoto.project(
      baseView(new Map([["hip", { pixel: [Number.NaN, 50], confidence: 0.9 }]])),
      { visible: new Map([["hip", [0, 0, 0]]]) },
    );
    assert.ok(!nanPixel.success);
    assert.equal(nanPixel.value?.rmsPx, null);
    assert.ok(nanPixel.errors.some((e) => e.path === "$input.view.visible"));

    const nanConfidence = AutoMovieRecoveryHumanPhoto.project(
      baseView(new Map([["hip", { pixel: [50, 50], confidence: Number.NaN }]])),
      { visible: new Map([["hip", [0, 0, 0]]]) },
    );
    assert.ok(!nanConfidence.success);
    assert.equal(nanConfidence.value?.rmsPx, null);
    assert.ok(nanConfidence.errors.some((e) => e.path === "$input.view.visible"));

    const nanPoint = AutoMovieRecoveryHumanPhoto.project(baseView(), {
      visible: new Map([["hip", [Number.NaN, 0, 0]]]),
    });
    assert.ok(!nanPoint.success);
    assert.equal(nanPoint.value?.rmsPx, null);
    assert.ok(nanPoint.errors.some((e) => e.path === "$input.candidate.visible"));

    const nanTranslationView = baseView();
    const nanTranslation = AutoMovieRecoveryHumanPhoto.project(
      { ...nanTranslationView, pose: { rotation: identity, translation: [0, Number.NaN, 2] } },
      { visible: new Map([["hip", [0, 0, 0]]]) },
    );
    assert.ok(!nanTranslation.success);
    assert.equal(nanTranslation.value, null);
    assert.ok(nanTranslation.errors.some((e) => e.path === "$input.view.pose.translation"));

    const nanUncertaintyView = baseView();
    const nanUncertainty = AutoMovieRecoveryHumanPhoto.project(
      {
        ...nanUncertaintyView,
        camera: { ...nanUncertaintyView.camera, uncertaintyPx: Number.NaN },
      },
      { visible: new Map([["hip", [0, 0, 0]]]) },
    );
    assert.ok(!nanUncertainty.success);
    assert.ok(nanUncertainty.errors.some((e) => e.path === "$input.view.camera.uncertaintyPx"));
  });
});
