import assert from "node:assert/strict";
import * as THREE from "three";
import { describe, test } from "vitest";

import type { IAutoMovieRenderMotionTrailSource } from "../../draw/IAutoMovieRenderMotionTrailSource";
import type { IAutoMovieRenderTrailChannel } from "../../draw/IAutoMovieRenderTrailChannel";
import { readTrailChannel } from "./readTrailChannel";

describe("readTrailChannel", (): void => {
  const sample: IAutoMovieRenderMotionTrailSource.ISample = {
    time: { filmTime: 0.5 },
    entry: null,
    path: "door",
    object: new THREE.Object3D(),
  };
  const base = { owner: "hinge", path: "door", id: "a", label: "A", unit: "1" };
  const scalar = (value: number | null): IAutoMovieRenderTrailChannel => ({
    ...base,
    type: "scalar",
    read: (): number | null => value,
  });

  test("hands the placed sample to the owner and keeps what it answers", (): void => {
    const asked: IAutoMovieRenderMotionTrailSource.ISample[] = [];
    const channel: IAutoMovieRenderTrailChannel = {
      ...base,
      type: "scalar",
      read: (at): number => {
        asked.push(at);
        return at.time.filmTime * 90;
      },
    };
    assert.deepEqual(readTrailChannel(channel, sample), {
      channel,
      value: 45,
      invalid: false,
    });
    assert.deepEqual(asked, [sample]);
    assert.equal(readTrailChannel(scalar(null), sample).value, null);
    assert.equal(readTrailChannel(scalar(null), sample).invalid, false);
  });

  test("marks a number that is not finite and keeps no value of it", (): void => {
    for (const value of [NaN, Infinity, -Infinity]) {
      const { value: kept, invalid } = readTrailChannel(scalar(value), sample);
      assert.deepEqual([kept, invalid], [null, true]);
    }
    const vector: IAutoMovieRenderTrailChannel = {
      ...base,
      type: "vector",
      space: "world",
      read: () => ({ x: 0, y: NaN, z: 0 }),
    };
    assert.equal(readTrailChannel(vector, sample).invalid, true);
    const frame: IAutoMovieRenderTrailChannel = {
      ...base,
      type: "frame",
      read: () => ({
        position: { x: 0, y: 0, z: 0 },
        rotation: { x: 0, y: 0, z: 0, w: NaN },
      }),
    };
    assert.equal(readTrailChannel(frame, sample).invalid, true);
  });

  test("copies plain numbers out of an object its owner uses again", (): void => {
    const shared: THREE.Vector3 = new THREE.Vector3(1, 2, 3);
    const { value } = readTrailChannel(
      { ...base, type: "vector", space: "local", read: () => shared },
      sample,
    );
    shared.set(0, 0, 0);
    assert.deepEqual(value, { x: 1, y: 2, z: 3 });
    const text = readTrailChannel(
      { ...base, unit: "", type: "text", read: (): string => "ajar" },
      sample,
    );
    assert.equal(text.value, "ajar");
  });
});
