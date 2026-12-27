import { AutoMovieFilmResponse } from "@automovie/film";
import type { IAutoMoviePlanFilmSamples } from "@automovie/interface";
import * as THREE from "three";

import type { IAutoMovieRenderAccumulateFilmSamplesProps } from "../../draw/IAutoMovieRenderAccumulateFilmSamplesProps";
import { readCameraLens } from "../camera-inspection/readCameraLens";
import { prepareLensShadows } from "../environment-lighting/prepareLensShadows";
import { offsetLens } from "./offsetLens";

/**
 * Place and draw every sub-frame sample of one frame into the film response
 * stage's running average, then place the frame's own second again.
 *
 * The samples are `planFilmSamples` of the frame's optics, which the
 * caller has read at `seconds` with `samples` set, in the scene it has placed
 * there. For each sample in order the
 * scene is placed at the sample's second by `seek` unless it stands there, so a
 * lens without a shutter places nothing again, the drawing camera is
 * resolved at that second, and, when the sample has an eye offset, the camera
 * is replaced by `scratch` moved by the offset along the camera's right and up
 * axes with its frustum sheared so the plane at the lens's `focusDistance`
 * projects unchanged (Haeberli and Akeley 1990, "The accumulation buffer",
 * SIGGRAPH). The stage then renders and adds that sample. Samples come in
 * ascending time. After the last sample the
 * scene is placed at `seconds` again, so marks, diagnostics and labels read
 * afterwards describe the frame's own second.
 *
 * The shear adds `−e × P₀₀ / f` and `−e × P₁₁ / f` to the projection's third
 * column for an eye offset `e` and focus distance `f`: a point at depth `f`,
 * seen from an eye moved by `e`, lands where the unmoved eye saw it. An
 * orthographic camera has no aperture and is drawn unmoved.
 *
 * @param props The stage, renderer, scene, optics, frame and raster, and the
 *   host's placement and camera callbacks.
 * @returns The samples drawn, in drawing order.
 */
export async function accumulateFilmSamples(
  props: IAutoMovieRenderAccumulateFilmSamplesProps,
): Promise<IAutoMoviePlanFilmSamples.ISample[]> {
  const samples: IAutoMoviePlanFilmSamples.ISample[] =
    AutoMovieFilmResponse.planAutoMovieFilmSamples({
      seconds: props.seconds,
      fps: props.fps,
      // The plan reads the angle for a lens alone.
      ...(props.fovY === null
        ? { optics: { ...props.optics, lens: undefined }, fovY: 90 }
        : { optics: props.optics, fovY: props.fovY }),
    });
  const focus: number | null = props.optics.lens?.focusDistance ?? null;
  // The caller has placed the frame's own second.
  let placed: number = props.seconds;
  async function place(seconds: number): Promise<void> {
    if (seconds === placed) return;
    await props.seek(seconds);
    placed = seconds;
  }
  const fixed: boolean = samples.length > 1 &&
    samples.every(({ seconds }) => seconds === props.seconds);
  let reuse: ReturnType<typeof prepareLensShadows>;
  for (const [index, sample] of samples.entries()) {
    await place(sample.seconds);
    const base: THREE.Camera = props.camera(sample.seconds);
    const camera: THREE.Camera =
      sample.eye !== null &&
      focus !== null &&
      readCameraLens(base).type === "perspective"
        ? offsetLens(props.scratch, base, sample.eye, focus)
        : base;
    function draw(): void {
      return props.stage.accumulate({
        renderer: props.renderer,
        scene: props.scene,
        camera,
        optics: props.optics,
        seconds: props.seconds,
        width: props.width,
        height: props.height,
        index,
        count: samples.length,
        ...(props.alpha === undefined ? {} : { alpha: props.alpha }),
      });
    }
    function render(): void {
      if (props.around === undefined) draw();
      else props.around(
        { camera, seconds: sample.seconds, index, count: samples.length },
        draw,
      );
    }
    if (reuse) reuse(camera, render);
    else render();
    if (fixed && index === 0)
      reuse = prepareLensShadows(props.scene, camera.layers.mask);
  }
  await place(props.seconds);
  return samples;
}
