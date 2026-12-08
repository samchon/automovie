import type {
  IAutoMovieMotionHumanSimulation,
  IAutoMoviePhysicalSegment,
  IAutoMoviePose,
} from "@automovie/interface";

import type { IHumanSimulatedPerformer } from "./IHumanSimulatedPerformer";
import type { IHumanSimulationReading } from "./IHumanSimulationReading";

/** Overlay solved bones where the simulation owns them at the sampled time. */
export function preparePoseFromHumanSimulation(
  reading: IHumanSimulationReading,
  { subject, profile, read, frame }: IHumanSimulatedPerformer,
): (t: number, kinematic: IAutoMoviePose) => IAutoMoviePose {
  const cache: IAutoMovieMotionHumanSimulation["simulation"]["cache"] =
    reading.record.simulation.cache;
  const ownership = profile.segments.map(
    ({ bone }: IAutoMoviePhysicalSegment) => reading.owned(subject, bone),
  );
  const start: number = reading.record.window.start;
  return (t: number, kinematic: IAutoMoviePose): IAutoMoviePose => {
    const time: number = Math.min(cache.end, Math.max(0, t - start));
    const owned: readonly boolean[] = ownership.map(
      (read): boolean => read(time) !== "authored",
    );
    return owned.every((own: boolean): boolean => !own)
      ? kinematic
      : read(kinematic, frame(time), owned);
  };
}
