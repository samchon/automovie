import { AutoMovieEngineKeyframeSearch } from "@automovie/engine";
import type { IAutoMoviePose } from "@automovie/interface";

import { findHumanSimulatedPerformer } from "../simulation-playback/findHumanSimulatedPerformer";
import type { IHumanSimulationReading } from "../simulation-playback/IHumanSimulationReading";
import { prepareHumanSimulationCoverage } from "../simulation-playback/prepareHumanSimulationCoverage";
import { preparePoseFromHumanSimulation } from "../simulation-playback/preparePoseFromHumanSimulation";
import { preparePlaybackOrdinals } from "./preparePlaybackOrdinals";

/** Read only the windows active at a film second, in bake order. */
export function prepareShownHumanPlaybackPose(
  windows: readonly IHumanSimulationReading[],
  subject: string,
): IShowBakedHumanPose | undefined {
  if (windows.length === 1) {
    const reading: IHumanSimulationReading = windows[0]!;
    const performer = findHumanSimulatedPerformer(reading, subject);
    if (performer === undefined) return undefined;
    const covers: (t: number) => boolean =
      prepareHumanSimulationCoverage(reading, performer);
    const show: IShowBakedHumanPose =
      preparePoseFromHumanSimulation(reading, performer);
    return (t: number, base: IAutoMoviePose): IAutoMoviePose =>
      covers(t) ? show(t, base) : base;
  }

  const layers: IHumanPlaybackLayer[] = [];
  for (const reading of windows) {
    const performer = findHumanSimulatedPerformer(reading, subject);
    if (performer === undefined) continue;
    const { end, last }: IHumanSimulationReading = reading;
    layers.push({
      start: reading.record.window.start,
      end,
      last,
      pose: preparePoseFromHumanSimulation(reading, performer),
    });
  }
  if (layers.length === 0) return undefined;

  // A window that ends where it starts, before the film's end, shows nothing.
  const admitted: IHumanPlaybackLayer[] = layers.filter(
    ({ start, end, last }: IHumanPlaybackLayer): boolean => last || start < end,
  );
  if (admitted.length === 0)
    return (_t: number, base: IAutoMoviePose): IAutoMoviePose => base;
  const boundaries: Set<number> = new Set();
  for (const { start, end, last } of admitted) {
    boundaries.add(start);
    if (!last) boundaries.add(end);
  }
  const times: number[] = [...boundaries].sort((a, b) => a - b);
  const after: (time: number) => number =
    AutoMovieEngineKeyframeSearch.prepareFirstAfter(
      times.length,
      (index: number): number => times[index]!,
    );
  const active: (leaf: number) => readonly number[] = preparePlaybackOrdinals(
    times.length,
    (cover): void => {
      for (const [index, { start, end, last }] of admitted.entries())
        cover(after(start) - 1, last ? times.length - 1 : after(end) - 2, index);
    },
  );
  return (t: number, base: IAutoMoviePose): IAutoMoviePose => {
    if (t < times[0]!) return base;
    let pose: IAutoMoviePose = base;
    for (const index of active(after(t) - 1))
      pose = admitted[index]!.pose(t, pose);
    return pose;
  };
}

/** A window bound to its performer and film clock. */
interface IHumanPlaybackLayer {
  start: number;
  end: number;
  last: boolean;
  pose: IShowBakedHumanPose;
}

/** Film seconds and the pose already shown by preceding windows. */
type IShowBakedHumanPose = (t: number, base: IAutoMoviePose) => IAutoMoviePose;
