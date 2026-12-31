import type * as THREE from "three";

import { SharedStage } from "./SharedStage";
import { ViewOrbit } from "./ViewOrbit";
import { tokenColor } from "./tokenColor";

/** A scene on a canvas whose camera a visitor turns. */
export interface IMountedView {
  /** Turn the camera by degrees and change its distance by a factor. */
  turn(azimuth: number, elevation: number, zoom: number): void;

  /** Put the camera back where it began. */
  reset(): void;

  /** Draw the scene again, because something in it changed. */
  redraw(): void;

  /** Stop drawing. The scene stays with its owner. */
  unmount(): void;
}

/**
 * Show a scene on a canvas of the page's one renderer, on the ground of the page's theme.
 *
 * @param tick Hears the time before each frame, milliseconds.
 */
export function mountView({ canvas, scene, opening, fov, tick, onDrawn }: {
  canvas: HTMLCanvasElement;
  scene: THREE.Scene;
  opening: ViewOrbit.IOpening;
  fov: number;
  tick?: (now: number) => void;
  onDrawn?: (copied: number) => void;
}): IMountedView {
  const orbit = new ViewOrbit(opening, fov);
  let dirty = true;
  function redraw(): void {
    dirty = true;
  }
  function paint(): void {
    scene.background = tokenColor(canvas, "--am-viewport");
    redraw();
  }
  paint();
  const themed = new MutationObserver(paint);
  themed.observe(document.documentElement, { attributes: true, attributeFilter: ["class", "style", "data-theme"] });
  const unregister = SharedStage.register({
    canvas,
    scene,
    camera: orbit.camera,
    onDrawn,
    tick: (now) => {
      tick?.(now);
      const changed = dirty;
      dirty = false;
      return changed;
    },
  });
  return {
    turn: (azimuth, elevation, zoom) => {
      orbit.turn(azimuth, elevation, zoom);
      redraw();
    },
    reset: () => {
      orbit.reset();
      redraw();
    },
    redraw,
    unmount: () => {
      themed.disconnect();
      unregister();
    },
  };
}
