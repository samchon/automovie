import assert from "node:assert/strict";
import { test } from "vitest";
import * as THREE from "three";

import { minFilter } from "./minFilter";
import { wrapMode } from "./wrapMode";

test("maps each canonical minification filter to its three.js constant", () => {
  assert.equal(minFilter("nearest"), THREE.NearestFilter);
  assert.equal(minFilter("linear"), THREE.LinearFilter);
  assert.equal(minFilter("nearestMipmapLinear"), THREE.NearestMipmapLinearFilter);
  assert.equal(minFilter("linearMipmapLinear"), THREE.LinearMipmapLinearFilter);
});

test("maps each canonical wrap mode to its three.js wrapping", () => {
  assert.equal(wrapMode("clamp"), THREE.ClampToEdgeWrapping);
  assert.equal(wrapMode("repeat"), THREE.RepeatWrapping);
  assert.equal(wrapMode("mirror"), THREE.MirroredRepeatWrapping);
});
