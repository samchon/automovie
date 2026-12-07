import {
  AutoMovieEngineFilmTolerance,
  AutoMovieEngineRigidTransform,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanPosture,
  IAutoMoviePropBox,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IHumanGloveMaterialKey } from "../../glove-fit/IHumanGloveMaterialKey";
import type { IHumanGloveProbe } from "../../glove-fit/IHumanGloveProbe";
import { preparePlacePreparedBone } from "../../prepared-track-sampling/preparePlacePreparedBone";
import type { IBodyEnvelope } from "./IBodyEnvelope";
import type { IGloveProbes } from "./IGloveProbes";
import type { IGloveTimes } from "./IGloveTimes";
import { placeGloveProbe } from "./placeGloveProbe";
import { projectSection } from "./projectSection";
import { refuse } from "./refuse";
import { vector } from "./vector";

/** Measure the actual laid limb against the cuff and the common chamber. */
export function measureHandEnvelope(
  probes: readonly IHumanGloveProbe[],
  placeBones: IGloveProbes["place"],
  project: (point: IAutoMovieVector3) => IAutoMovieVector3,
  relative: (world: IAutoMovieRigidTransform) => IAutoMovieRigidTransform,
  readPosture: (time: number) => IAutoMovieMotionHumanPosture,
  wrist: ReturnType<typeof preparePlacePreparedBone>,
  palm: IAutoMovieVector3,
  samples: readonly IHumanGloveMaterialKey[],
  { ready, opening, clear }: IGloveTimes,
  firstCuff: number,
  lastCuff: number,
): readonly (readonly IBodyEnvelope[])[] {
  const plane: number = firstCuff - AutoMovieEngineFilmTolerance.SITE;
  function read(time: number): IBodyEnvelope[] {
    const posture: IAutoMovieMotionHumanPosture = readPosture(time);
    if (time === opening) {
      const point: IAutoMovieVector3 = project(
        AutoMovieEngineRigidTransform.preparePoint(wrist(posture))(palm),
      );
      const gap: number = vector.length(point);
      if (gap > AutoMovieEngineFilmTolerance.SITE) refuse("opening", gap, "land the palm centre on the measured cuff at the opening cue");
    }
    const frames: IAutoMovieRigidTransform[] = placeBones(posture);
    return probes.map((probe: IHumanGloveProbe): IBodyEnvelope => {
      const transform: IAutoMovieRigidTransform = relative(placeGloveProbe(frames, probe));
      const tight: IAutoMoviePropBox = probe.bounds(transform);
      if (probe.digit && time === ready && tight.max.z >= firstCuff)
        refuse("opening", time, "align the entire hand outside the material cuff before insertion");
      if (probe.digit && time >= clear && tight.min.z <= lastCuff)
        refuse("opening", time, "place the entire displayed hand past the material cuff at clear");
      return projectSection(probe.corners, transform, tight, plane);
    });
  }
  const observations: readonly (readonly IBodyEnvelope[])[] = samples.map(
    ({ time }) => read(time),
  );
  return observations.map((at, index): readonly IBodyEnvelope[] => {
    if (index === 0) return at;
    const before: readonly IBodyEnvelope[] = observations[index - 1]!;
    const midway: readonly IBodyEnvelope[] = read(
      (samples[index - 1]!.time + samples[index]!.time) / 2,
    );
    return at.map((current, shape): IBodyEnvelope => {
      const first: IBodyEnvelope = before[shape]!;
      const middle: IBodyEnvelope = midway[shape]!;
      return {
        minX: Math.min(first.minX, middle.minX, current.minX),
        maxX: Math.max(first.maxX, middle.maxX, current.maxX),
        minY: Math.min(first.minY, middle.minY, current.minY),
        maxY: Math.max(first.maxY, middle.maxY, current.maxY),
        near: Math.min(first.near, middle.near, current.near),
        depth: Math.max(first.depth, middle.depth, current.depth),
      };
    });
  });
}
