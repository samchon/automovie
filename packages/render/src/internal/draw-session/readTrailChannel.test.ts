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
    assert.deepEqual(readTrailChannel(channel, sample), { channel, value: 45 });
    assert.deepEqual(asked, [sample]);
    for (const value of [null, Infinity])
      assert.equal(readTrailChannel(scalar(value), sample).value, value);
    for (const type of ["vector", "frame"] as const)
      assert.equal(
        readTrailChannel({ ...base, type, space: "world", read: () => null }, sample).value,
        null,
      );
  });

  test("copies plain numbers out of an object its owner uses again", (): void => {
    const shared: THREE.Vector3 = new THREE.Vector3(1, 2, 3);
    const { value } = readTrailChannel(
      { ...base, type: "vector", space: "local", read: () => shared },
      sample,
    );
    const turn: THREE.Quaternion = new THREE.Quaternion(0, 1, 0, 0);
    const place = readTrailChannel(
      { ...base, type: "frame", read: () => ({ position: shared, rotation: turn }) },
      sample,
    );
    shared.set(0, 0, 0);
    turn.identity();
    assert.deepEqual(value, { x: 1, y: 2, z: 3 });
    assert.deepEqual(place.value, {
      position: { x: 1, y: 2, z: 3 },
      rotation: { x: 0, y: 1, z: 0, w: 0 },
    });
    const text = readTrailChannel(
      { ...base, unit: "", type: "text", read: (): string => "ajar" },
      sample,
    );
    assert.equal(text.value, "ajar");
  });
});
