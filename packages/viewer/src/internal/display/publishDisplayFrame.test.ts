import assert from "node:assert/strict";
import { test } from "vitest";
import * as THREE from "three";

import type { AutoMovieViewerDisplay } from "../../display/AutoMovieViewerDisplay";

import { publishDisplayFrame } from "./publishDisplayFrame";

void test("uses a native event to publish explicit redraws without relabeling ordinary frames", () => {
  const native = new EventTarget();
  const frames: AutoMovieViewerDisplay.ICompletedFrame[] = [];
  native.addEventListener("automovie:completed-frame", (event) => {
    assert.ok(event instanceof CustomEvent);
    frames.push((event as CustomEvent<AutoMovieViewerDisplay.ICompletedFrame>).detail);
  });
  const frame: AutoMovieViewerDisplay.ICompletedFrame = {
    scene: new THREE.Scene(),
    camera: new THREE.PerspectiveCamera(),
    pass: "beauty",
    elapsedSeconds: 2.5,
    changed: false,
  };
  let optedIn: boolean = true;
  const canvas: AutoMovieViewerDisplay.IFrameCanvas = {
    getAttribute: (name) => name === "data-automovie-frame-observer" && optedIn ? "on" : null,
    dispatchEvent: (event) => native.dispatchEvent(event),
  };
  for (const _ of [0, 1]) publishDisplayFrame({ canvas, frame, explicitDraw: true });
  assert.equal(frames.length, 2);
  for (const completed of frames) {
    assert.equal(completed.changed, true);
    assert.equal(completed.scene, frame.scene);
    assert.equal(completed.camera, frame.camera);
  }
  assert.equal(frame.changed, false);

  const eager = { ...frame, changed: undefined };
  const changed = { ...frame, changed: true };
  for (const ordinary of [frame, eager, changed])
    publishDisplayFrame({ canvas, frame: ordinary });
  assert.equal(frames[2], frame);
  assert.equal(frames[3], eager);
  assert.equal(frames[4], changed);
  optedIn = false;
  publishDisplayFrame({ canvas, frame, explicitDraw: true });
  publishDisplayFrame({ canvas: {}, frame, explicitDraw: true });
  publishDisplayFrame({ canvas: { getAttribute: () => "on" }, frame });
  assert.equal(frames.length, 5);
});
