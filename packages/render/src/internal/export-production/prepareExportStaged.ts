import type {
  IAutoMovieExportError,
  IAutoMovieExportSource,
  IAutoMovieResult,
  IAutoMovieStagedBody,
  IAutoMovieStagedSampleBody,
} from "@automovie/interface";

import type { AutoMovieRenderExport } from "../../delivery/AutoMovieRenderExport";

import type { IAutoMovieRenderBodyBinding } from "../../scene/mesh/IAutoMovieRenderBodyBinding";
import { bindStagedBody } from "../skeletal-pose/bindStagedBody";
import type { IExportTrack } from "./IExportTrack";
import { exportFrameError } from "./exportFrameError";
import { listExportTracks } from "./listExportTracks";
import { readExportTracks } from "./readExportTracks";
import { stagedSeconds } from "./stagedSeconds";

/**
 * Read the local values that the renderer writes for one body of a staged motion, so a
 * file moves as the picture does. The body of any rig is exported, with a skeleton or
 * without one.
 *
 * A body that does not exist for a time has a scale of 0 then and keeps its last place.
 */
export function prepareExportStaged(
  props: AutoMovieRenderExport.IStaged,
): IAutoMovieResult<AutoMovieRenderExport.IStagedClip, IAutoMovieExportError, null> {
  const { body, id, model, source, target, times = [] }: AutoMovieRenderExport.IStaged = props;
  const { motion, body: number, interval, read }: AutoMovieRenderExport.IStaged["motion"] = props.motion;
  const errors: IAutoMovieExportError[] = [];
  if (source[0] === "model" && source[1] !== model.id)
    errors.push(exportFrameError("source", source[1], "the selected model identity"));
  if (target.object.parent !== null) errors.push(exportFrameError("target", model.id, "a detached model"));
  if (model.origin !== "generated") errors.push(exportFrameError("target", model.id, "a generated hierarchy"));
  if (interval.end <= interval.start) errors.push(exportFrameError("motion.interval", interval.end, "an interval with a length"));
  for (const time of times) if (time < interval.start || time > interval.end)
    errors.push(exportFrameError("times", time, "a mandatory observation inside the interval"));
  const staged: IAutoMovieStagedBody | undefined = motion.bodies[number];
  if (!staged) errors.push(exportFrameError("motion.body", number, "a body of the motion"));

  const lives: boolean = !staged || staged.exists.some(({ start, end }): boolean => start <= interval.start && end >= interval.end);
  let present: boolean = true;
  // The model has to be at rest where it is bound, and where its hierarchy is listed.
  const binding: IAutoMovieRenderBodyBinding | null = errors.length ? null : bindStagedBody(target, body);
  const slides: ReadonlySet<string> = new Set(body.rig.coordinates
    .filter((coordinate): boolean => coordinate.motion === "slide").map(({ link }): string => body.rig.links[link]!.id));
  const tracks: readonly IExportTrack[] = binding ? listExportTracks(props, errors, lives ? undefined : (): boolean => !present, slides) : [];
  if (!binding || errors.length) return { success: false, value: null, errors };

  const seconds: readonly number[] = [...new Set([...stagedSeconds(motion, interval), ...times])].sort((a, b): number => a - b);
  const local: readonly number[] = seconds.map((second): number => second - interval.start);
  /** The second of the motion of each local time, which its difference may miss by a rounding. */
  const exact: ReadonlyMap<number, number> = new Map(local.map((time, i): readonly [number, number] => [time, seconds[i]!]));
  return {
    success: true,
    value: {
      id,
      duration: local.at(-1)!,
      channels: tracks.map(({ source: address, path }): IAutoMovieExportSource.IChannel =>
        ({ source: address, path, times: local, interpolation: path === "scale" && address.at(-2) !== "stretch" ? "STEP" : "sampled" })),
      bare: binding.bare,
      silent: binding.silent,
      loose: (staged!.rig.rig.loose ?? []).filter(({ type }): boolean => type !== "joints").map(({ id: part }): string => part),
      sample: (time, side): number[][] | IAutoMovieExportError => {
        const second: number = exact.get(time) ?? interval.start + time;
        const sample: IAutoMovieStagedSampleBody = read(second, side === "before" || second >= interval.end ? "left" : "right");
        present = sample.type === "present";
        if (present) binding.write(sample);
        return readExportTracks(tracks);
      },
    },
  };
}
