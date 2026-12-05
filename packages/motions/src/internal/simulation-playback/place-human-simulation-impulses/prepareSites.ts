import {
  AutoMovieEngineKinematics,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanForce,
  IAutoMovieMotionHumanImpulse,
  IAutoMovieMotionHumanPerformance,
  IAutoMovieHumanoidSurfaces,
  IAutoMovieResolvedBone,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IClock } from "./IClock";

/** Bind impulse sites on the fixed grid and group their bone demand by sample. */
export function prepareSites(
  forces: readonly IAutoMovieMotionHumanForce[],
  performers: readonly IPerformer[],
  { start, count, rate }: IClock,
): ISites {
  const end: number = start + count / rate;
  const places: Map<string, number> = new Map();
  const demands: IFrameDemands[] = performers.map(
    ({ subject }: IPerformer, place: number): IFrameDemands => {
      if (!places.has(subject)) places.set(subject, place);
      return new Map();
    },
  );
  const sites: IImpulseSite[] = [];
  for (const force of forces) {
    if (
      force.kind !== "impulse" ||
      !(start <= force.time) ||
      !(force.time < end)
    )
      continue;
    const place: number | undefined = places.get(force.subject);
    if (place === undefined) continue;
    // The engine applies step k's impulse before it takes that native step.
    const sample: number = Math.round((force.time - start) * rate);
    const step: number = Math.min(count, sample + 1);
    const site: IImpulseSite = bindSite(force, performers[place]!, place, step);
    sites.push(site);
    const demand: IFrameDemands = demands[place]!;
    let bones: Set<AutoMovieHumanoidBone> | undefined = demand.get(step - 1);
    if (bones === undefined) {
      bones = new Set();
      demand.set(step - 1, bones);
    }
    bones.add(site.bone);
  }
  return { sites, demands };
}

/** Resolve the same site bone for row demand and for world-space placement. */
function bindSite(
  force: IAutoMovieMotionHumanImpulse,
  { displayed }: IPerformer,
  place: number,
  step: number,
): IImpulseSite {
  const { at }: IAutoMovieMotionHumanImpulse = force;
  if (at.type === "region") {
    const region: IAutoMovieHumanoidSurfaces.IFrame =
      displayed.body.surfaces.regions[at.region];
    const resolve: ReturnType<
      typeof AutoMovieEngineKinematics.prepareResolveAutoMovieHumanoidSurfacePlace
    > =
      AutoMovieEngineKinematics.prepareResolveAutoMovieHumanoidSurfacePlace(region);
    return {
      force,
      place,
      step,
      bone: region.bone,
      point: (frame: IAutoMovieResolvedBone): IAutoMovieVector3 =>
        resolve(frame).point,
    };
  }
  return {
    force,
    place,
    step,
    bone: at.bone,
    point: (frame: IAutoMovieResolvedBone): IAutoMovieVector3 =>
      AutoMovieEngineVector3.add(
        frame.worldPosition,
        AutoMovieEngineQuaternion.rotateVector(frame.worldRotation, at.point),
      ),
  };
}

interface IPerformer {
  subject: string;
  displayed: Pick<IAutoMovieMotionHumanPerformance.IDisplayedPerformer, "body">;
}

type IFrameDemands = Map<number, Set<AutoMovieHumanoidBone>>;

interface ISites {
  sites: readonly IImpulseSite[];
  demands: readonly ReadonlyMap<number, ReadonlySet<AutoMovieHumanoidBone>>[];
}

export interface IImpulseSite {
  force: IAutoMovieMotionHumanImpulse;
  place: number;
  step: number;
  bone: AutoMovieHumanoidBone;
  point: (frame: IAutoMovieResolvedBone) => IAutoMovieVector3;
}
