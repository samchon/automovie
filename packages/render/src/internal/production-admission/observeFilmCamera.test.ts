import assert from "node:assert/strict";
import * as THREE from "three";
import { test } from "vitest";

import { observeFilmCamera } from "./observeFilmCamera";

test("a standing film shares only a reading of the same camera and named limits", () => {
  const sample: Parameters<typeof observeFilmCamera>[0]["sample"] = {
    scene: new THREE.Scene(), camera: new THREE.PerspectiveCamera(), mode: "viewer",
    width: 32, height: 24, time: { filmTime: 0 },
  };
  const clock = { skipped: false, expired: () => false, finish: () => undefined };
  const cache = {};
  const target = { path: "crate", target: undefined };
  const props = { sample, targets: [{ ...target, minScreenHeight: 0.1 }] };
  const first = observeFilmCamera(props, cache, clock, true);
  assert.equal(observeFilmCamera(props, cache, clock, true), first);
  const changed = { sample, targets: [{ ...target, minScreenMargin: 0.1 }] };
  const next = observeFilmCamera(changed, cache, clock, true);
  assert.notEqual(next, first);
  assert.deepEqual(next, observeFilmCamera(changed, {}, clock, true));
  const resized = { ...changed, sample: { ...sample, width: 64 } };
  const wide = observeFilmCamera(resized, cache, clock, true);
  assert.notEqual(wide, next);
  observeFilmCamera({ sample, targets: [] }, cache, clock, true);
  assert.notEqual(observeFilmCamera(resized, cache, clock, true), wide);
});
