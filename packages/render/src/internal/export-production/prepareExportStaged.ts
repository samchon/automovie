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
import type { IStagedSeconds } from "./IStagedSeconds";
import { exportFrameError } from "./exportFrameError";
import { listExportTracks } from "./listExportTracks";
import { listSlidingLinks } from "./listSlidingLinks";
import { listStagedLosses } from "./listStagedLosses";
import { readExportTracks } from "./readExportTracks";
import { stagedSeconds } from "./stagedSeconds";

/**
 * Read the local values that the renderer writes for one body of a staged motion, so a
 * file moves as the picture does. The body of any rig is exported, with a rig of its skin or
 * without one, and of a model from a file as of a generated one. What of the body or of
 * the asked seconds cannot be exported is left out and named beside the clip. A link that comes
 * off has a place of its own from the first second on.
 *
 * A body that does not exist for a time has a scale of 0 then and keeps its last place.
 */
export function prepareExportStaged(
  props: AutoMovieRenderExport.IStaged,
): IAutoMovieResult<AutoMovieRenderExport.IStagedClip, IAutoMovieExportError, AutoMovieRenderExport.IStagedClip | null> {
  const { body, id, model, source, target, times = [] }: AutoMovieRenderExport.IStaged = props;
  const { motion, body: number, interval, read }: AutoMovieRenderExport.IStaged["motion"] = props.motion;
  const errors: IAutoMovieExportError[] = [];
  if (source[0] === "model" && source[1] !== model.id)
    errors.push(exportFrameError("source", source[1], "the selected model identity"));
  if (interval.end <= interval.start)
    errors.push(exportFrameError("motion.interval", interval.end, "an interval with a length"));
  const staged: IAutoMovieStagedBody | undefined = motion.bodies[number];
  if (!staged)
    errors.push(exportFrameError("motion.body", number, "a body of the motion"));
  // Nothing of the clip is known without these.
  if (!staged || errors.length) return { success: false, value: null, errors };
  const inside = (time: number): boolean => time >= interval.start &&
    time <= interval.end;
  for (const time of times) if (!inside(time))
    errors.push(exportFrameError("times", time, "a mandatory observation inside the interval"));

  const lives: boolean = staged.exists.some(
    ({ start, end }): boolean => start <= interval.start && end >= interval.end,
  );
  let present: boolean = true;
  // The model has to be at rest where it is bound, and where its hierarchy is listed.
  const binding: IAutoMovieRenderBodyBinding = bindStagedBody(
    { ...target, plain: true },
    body,
  );
  const tracks: readonly IExportTrack[] = listExportTracks(
    props,
    errors,
    lives ? undefined : (): boolean => !present,
    new Set([
      ...listSlidingLinks(model.rig, body.rig),
      ...(staged.parted ?? []).map(({ link }): string => staged.rig.links[link]!.id),
    ]),
  );

  const { breaks, keys }: IStagedSeconds = stagedSeconds(
    motion,
    number,
    interval,
  );
  const seconds: readonly number[] = [...new Set([...keys, ...times.filter(inside)])].sort(
    (a, b): number => a - b,
  );
  const local: readonly number[] = seconds.map(
    (second): number => second - interval.start,
  );
  /** The second of the motion of each local time, which its difference may miss by a rounding. */
  const exact: ReadonlyMap<number, number> = new Map(
    local.map((time, i): readonly [number, number] => [time, seconds[i]!]),
  );
  const value: AutoMovieRenderExport.IStagedClip = {
    id,
    duration: local.at(-1)!,
    breaks: breaks.map((second): number => second - interval.start),
    channels: tracks.map((
      { source: address, path, interpolation },
    ): IAutoMovieExportSource.IChannel =>
      ({ source: address, path, times: local, interpolation })),
    bare: binding.bare,
    silent: binding.silent,
    loose: (staged.rig.rig.loose ?? []).filter(({ type }): boolean => type !== "joints").map((
      { id: part },
    ): string => part),
    outcomes: listStagedLosses(source, model, motion, number),
    sample: (time, side): number[][] | IAutoMovieExportError => {
      const second: number = exact.get(time) ?? interval.start + time;
      const sample: IAutoMovieStagedSampleBody = read(second, side === "before" || second >= interval.end ? "left" : "right");
      present = sample.type === "present";
      if (present) binding.write(sample);
      return readExportTracks(tracks);
    },
  };
  return errors.length === 0
    ? { success: true, value }
    : { success: false, value, errors };
}
