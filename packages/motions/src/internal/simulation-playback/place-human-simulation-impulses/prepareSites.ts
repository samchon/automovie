import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanForce,
} from "@automovie/interface";

import type { IClock } from "./IClock";
import type { IImpulseSite } from "./IImpulseSite";
import type { IFrameDemands } from "./prepare-sites/IFrameDemands";
import type { IPerformer } from "./prepare-sites/IPerformer";
import type { ISites } from "./prepare-sites/ISites";
import { bindSite } from "./prepare-sites/bindSite";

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
