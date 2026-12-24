import type {
  IAutoMovieExportError,
  IAutoMovieExportSource,
  IAutoMovieKeyframe,
  IAutoMovieResult,
} from "@automovie/interface";

import type { AutoMovieRenderExport } from "../../delivery/AutoMovieRenderExport";
import { AutoMovieRenderPlayer } from "../../scene/animation/AutoMovieRenderPlayer";
import type { IExportTrack } from "./IExportTrack";
import { exportFrameError } from "./exportFrameError";
import { listExportTracks } from "./listExportTracks";
import { readExportTracks } from "./readExportTracks";

/**
 * Read final local values from the same expression, joint, gaze and ROM
 * player as the viewer.
 */
export function prepareExportMotion(
  props: AutoMovieRenderExport.IMotion,
): IAutoMovieResult<IAutoMovieExportSource.IClip, IAutoMovieExportError, null> {
  const { model, motion, source, target }: AutoMovieRenderExport.IMotion = props;
  const errors: IAutoMovieExportError[] = [];
  const skeleton: typeof model.skeleton = model.skeleton;
  if (!skeleton || skeleton.id !== motion.skeleton)
    errors.push(exportFrameError("motion.skeleton", motion.skeleton, "the selected model's skeleton"));
  if (source[0] === "model" && source[1] !== model.id)
    errors.push(exportFrameError("source", source[1], "the selected model identity"));
  if (model.origin !== "generated" || target.object.parent !== null ||
    target.afterAutoMovieFrame || target.expressionTargets?.length)
    errors.push(exportFrameError("target", model.id, "a detached generated rig without external frame hooks"));
  if (motion.duration <= 0 || motion.keyframes.length < 2)
    errors.push(exportFrameError("motion", motion.id, "a positive admitted motion with at least two keys"));
  const knots: Set<number> = new Set();
  const before: Map<number, number> = new Map();
  let step: boolean = true;
  let prior: IAutoMovieKeyframe | undefined;
  for (const [index, key] of motion.keyframes.entries()) {
    if (
      key.time < 0 ||
      key.time > motion.duration ||
      (prior !== undefined && key.time <= prior.time)
    )
      errors.push(exportFrameError("motion.keyframes[" + index + "].time", key.time, "strictly increasing key seconds"));
    if (prior?.easing === "step") before.set(key.time, prior.time);
    else if (prior) step = false;
    knots.add(key.time);
    prior = key;
  }
  for (const time of props.times ?? []) {
    if (time < 0 || time > motion.duration)
      errors.push(exportFrameError("times", time, "a mandatory observation in this cycle"));
    knots.add(time);
  }
  const times: number[] = Array.from(knots).sort(
    (a: number, b: number): number => a - b,
  );
  const tracks: readonly IExportTrack[] = listExportTracks(props, errors);
  if (!skeleton || errors.length)
    return { success: false, value: null, errors };

  // Read a single cycle unwrapped so the incoming limit at a repeat
  // seam retains the last pose. The exact seam belongs to the first.
  let player: AutoMovieRenderPlayer | undefined;
  return {
    success: true,
    value: {
      id: motion.id, duration: motion.duration,
      channels: tracks.map((
        { source: address, path },
      ): IAutoMovieExportSource.IChannel =>
        ({ source: address, path, times, interpolation: step ? "STEP" : "sampled" })),
      sample(
        time: number,
        side: "at" | "before" | "after",
      ): number[][] | IAutoMovieExportError {
        player ??= new AutoMovieRenderPlayer(target, skeleton,
          motion.loop === "repeat" ? { ...motion, loop: "none" } : motion,
          props.jointAxes, props.clampToRom, props.restFrames);
        const at: number = side === "before" ? (before.get(time) ?? time) :
          motion.loop === "repeat" && time === motion.duration ? 0 : time;
        player.update(at);
        return readExportTracks(tracks);
      },
    },
  };
}
