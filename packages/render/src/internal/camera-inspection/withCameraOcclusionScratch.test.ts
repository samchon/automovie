import assert from "node:assert/strict";
import * as THREE from "three";
import { describe, test } from "vitest";

import type { ICameraOcclusionScratch } from "./ICameraOcclusionScratch";
import { withCameraOcclusionScratch } from "./withCameraOcclusionScratch";

describe("withCameraOcclusionScratch", (): void => {
  function watch({ isolated, whole }: ICameraOcclusionScratch, disposed: string[]): void {
    isolated.addEventListener("dispose", (): void => void disposed.push("isolated"));
    whole.addEventListener("dispose", (): void => void disposed.push("whole"));
  }

  test("lends two float pictures with one sample and gives them back", (): void => {
    const disposed: string[] = [];
    const answer: string = withCameraOcclusionScratch((scratch): string => {
      watch(scratch, disposed);
      for (const { texture, samples, depthBuffer } of [scratch.isolated, scratch.whole])
        assert.deepEqual([texture.type, texture.format, samples, depthBuffer], [THREE.FloatType, THREE.RGBAFormat, 0, true]);
      assert.deepEqual(disposed, []);
      return "read";
    });
    assert.equal(answer, "read");
    assert.deepEqual(disposed, ["isolated", "whole"]);
  });

  test("gives them back when the audit throws", (): void => {
    const disposed: string[] = [];
    assert.throws((): void => withCameraOcclusionScratch((scratch): never => {
      watch(scratch, disposed);
      throw new Error("lost");
    }), /lost/u);
    assert.deepEqual(disposed, ["isolated", "whole"]);
  });
});
