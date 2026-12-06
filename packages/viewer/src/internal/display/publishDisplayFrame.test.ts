import * as THREE from "three";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { AutoMovieViewerDisplay } from "../../display/AutoMovieViewerDisplay";

import { publishDisplayFrame } from "./publishDisplayFrame";
import { redrawDisplayFrame } from "./redrawDisplayFrame";
import { createDisplayClock } from "./createDisplayClock";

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

/** Record completed source frames independently of the requested draw clock. */
function originalDraw() {
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera();
  const clock = createDisplayClock();
  clock.complete(2);
  function snapshot(seconds?: number): AutoMovieViewerDisplay.ICompletedFrame {
    return { scene, camera, pass: "beauty", elapsedSeconds: seconds };
  }
  let frame: AutoMovieViewerDisplay.ICompletedFrame | undefined = snapshot(2);
  const published = [2];
  const replace = (seconds?: number): void => {
    frame = snapshot(seconds);
  };
  const publish = (_frame: AutoMovieViewerDisplay.ICompletedFrame, seconds: number): void => {
    clock.complete(seconds);
    published.push(seconds);
  };
  return {
    replace,
    clear: (): void => {
      frame = undefined;
    },
    explicit: (seconds: number): void => {
      frame = snapshot(seconds);
      publish(frame, seconds);
    },
    redraw: (seconds: number, produce: (seconds: number) => void, commit = publish): void =>
      redrawDisplayFrame({
        seconds,
        options: {
          completedCount: () => published.length,
          completedSeconds: clock.current,
          readFrame: () => frame,
          produce,
          publish: commit,
        },
      }),
    published,
    clock,
  };
}

void test("accepts fresh timed, untimed and explicit original redraws exactly once", () => {
  const owner = originalDraw();
  for (const stale of [2, 3])
    assert.throws(() => owner.redraw(stale, () => {}), /did not complete a new redraw/);
  owner.replace();
  for (const stale of [2, 3])
    assert.throws(() => owner.redraw(stale, () => {}), /did not complete a new redraw/);
  assert.deepEqual(owner.published, [2]);
  owner.redraw(3, owner.replace);
  owner.redraw(4, () => owner.replace());
  owner.redraw(5, owner.explicit);
  assert.deepEqual(owner.published, [2, 3, 4, 5]);
  assert.equal(owner.clock.current(), 5);
});

void test("preserves authority and cause after a missing, mismatched or refused completion", () => {
  const owner = originalDraw();
  assert.throws(() => owner.redraw(5, () => owner.replace(3)), /different scene time/);
  assert.throws(() => owner.redraw(4, owner.clear), /did not complete a new redraw/);
  assert.throws(() => owner.redraw(5, owner.replace, () => {}), /did not complete the requested/);
  const refusal = new Error("source refused");
  assert.throws(() => owner.redraw(5, () => {
    throw refusal;
  }), (error) => error === refusal);
  assert.deepEqual(owner.published, [2]);
  assert.throws(() => owner.redraw(5, () => owner.explicit(3)), /did not complete the requested/);
  assert.equal(owner.clock.current(), 3);
  assert.deepEqual(owner.published, [2, 3]);
});
