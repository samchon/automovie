import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanPerformanceState,
  IAutoMovieMotionHumanProp,
  IAutoMovieResolvedBones,
} from "@automovie/interface";

import {
  prepareHumanPerformanceBones,
} from "../human-performance-reading/prepareHumanPerformanceBones";
import {
  readHumanPerformancePerson,
} from "../human-performance-reading/readHumanPerformancePerson";
import type { IHumanPerformanceState } from "../performance-state/IHumanPerformanceState";
import type { HumanSoftBoundaryBoneReader } from "./HumanSoftBoundaryBoneReader";

/** Bind sparse bone demand for fixed anchor geometry and active grip hands across replay steps. */
export function prepareHumanSoftBoundaryBones(
  state: IHumanPerformanceState,
  domain: IAutoMovieMotionHumanProp.ICompiledSoftDomain,
  windows: readonly IAutoMovieMotionHumanPerformanceState.IGrip[],
  count: number,
  dt: number,
): HumanSoftBoundaryBoneReader {
  const actors: Map<string, ISoftBoneDemand> = new Map();
  const demandOf = (subject: string): ISoftBoneDemand => {
    let found: ISoftBoneDemand | undefined = actors.get(subject);
    if (found === undefined) {
      readHumanPerformancePerson(state, subject);
      found = { fixed: new Set(), windows: [] };
      actors.set(subject, found);
    }
    return found;
  };
  for (const { binding } of domain.anchors)
    if (binding?.kind === "actor-bone")
      demandOf(binding.actor).fixed.add(binding.bone);
  for (const collider of domain.colliders) {
    if (collider.kind !== "body-capsule") continue;
    const fixed: Set<AutoMovieHumanoidBone> = demandOf(collider.actor).fixed;
    fixed.add(collider.capsule.from);
    fixed.add(collider.capsule.to);
  }
  if ("lattice" in domain && domain.skin !== undefined && domain.skin !== null) {
    const { skin } = domain;
    const fixed: Set<AutoMovieHumanoidBone> = demandOf(skin.actor).fixed;
    for (const particle of skin.particles)
      for (const { bone } of particle.weights) fixed.add(bone);
  }
  for (const { subject, side, start, end } of windows)
    demandOf(subject).windows.push({
      first: Math.max(0, Math.floor(start / dt)),
      last: Math.min(count, Math.ceil(end / dt)),
      hand: side === "left" ? 1 : 2,
    });

  // Keep one forward-kinematics demand for each hand combination. Like ozz's
  // LocalToModelJob bounds, the engine reads only the requested hierarchy.
  // https://github.com/guillaumeblanc/ozz-animation/blob/744eb9d99f606eda849acb0b1204f7a3dc20bca1/include/ozz/animation/runtime/local_to_model_job.h#L84-L107
  const read: Map<string, readonly (IAutoMovieResolvedBones | undefined)[]> =
    new Map();
  for (const { performer: { subject } } of state.people) {
    const demand: ISoftBoneDemand | undefined = actors.get(subject);
    if (demand === undefined) continue;
    const readers: ((time: number) => IAutoMovieResolvedBones)[] = [];
    const samples: (IAutoMovieResolvedBones | undefined)[] = Array.from(
      { length: count + 1 },
      (_: unknown, k: number): IAutoMovieResolvedBones | undefined => {
        let hands: number = 0;
        for (const { first, last, hand } of demand.windows)
          if (first <= k && k <= last) hands |= hand;
        if (hands === 0 && demand.fixed.size === 0) return undefined;
        let shown: ((time: number) => IAutoMovieResolvedBones) | undefined =
          readers[hands];
        if (shown === undefined) {
          const names: Set<AutoMovieHumanoidBone> = new Set(demand.fixed);
          if ((hands & 1) !== 0) names.add("leftHand");
          if ((hands & 2) !== 0) names.add("rightHand");
          shown = prepareHumanPerformanceBones(state, subject, [
            ...names,
          ]);
          readers[hands] = shown;
        }
        return shown(k * dt);
      },
    );
    read.set(subject, samples);
  }
  return (person: string): ((k: number) => IAutoMovieResolvedBones) => {
    const samples: readonly (IAutoMovieResolvedBones | undefined)[] =
      read.get(person)!;
    const empty: IAutoMovieResolvedBones = [];
    return (k: number): IAutoMovieResolvedBones => samples[k] ?? empty;
  };
}

/** The bones an actor's fixed boundaries and grip windows read. */
interface ISoftBoneDemand {
  readonly fixed: Set<AutoMovieHumanoidBone>;
  readonly windows: IGripBoneWindow[];
}

/** The inclusive steps where a hand can supply a grip observation. */
interface IGripBoneWindow {
  first: number;
  last: number;
  hand: 1 | 2;
}
