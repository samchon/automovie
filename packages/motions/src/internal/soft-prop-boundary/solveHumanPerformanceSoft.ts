import type {
  IAutoMovieMotionHumanPerformanceSoft,
  IAutoMovieMotionHumanPerformanceState,
  IAutoMovieMotionHumanProp,
  IAutoMovieSoftAnchor,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IHumanPerformanceState } from "../performance-state/IHumanPerformanceState";
import { refuseRigidHumanPerformanceProp as refuseRigid } from "../human-performance-reading/refuseRigidHumanPerformanceProp";
import { HumanPerformanceSoftBudget } from "../human-performance-reading/HumanPerformanceSoftBudget";
import { prepareHumanSoftBoundarySeed } from "./prepareHumanSoftBoundarySeed";
import { prepareHumanPerformanceSoftRims } from "../human-performance-reading/prepareHumanPerformanceSoftRims";
import { collectHumanGrips } from "../prop-custody/collectHumanGrips";
import { prepareHumanPerformanceCuffHandoff } from "../human-performance-reading/prepareHumanPerformanceCuffHandoff";
import type { HumanSoftBoundaryBoneReader } from "./HumanSoftBoundaryBoneReader";
import { prepareHumanSoftBoundaryBones } from "./prepareHumanSoftBoundaryBones";
import { prepareHumanSoftGripSockets } from "./prepareHumanSoftGripSockets";
import type { ISoftSettlement } from "./solve-human-performance-soft/ISoftSettlement";
import { prepareSettlement } from "./solve-human-performance-soft/prepareSettlement";
import { admitMaterialParticle } from "./solve-human-performance-soft/admitMaterialParticle";
import { admitMaterialContact } from "./solve-human-performance-soft/admitMaterialContact";
import { nearest } from "./solve-human-performance-soft/nearest";

/**
 * Solve a soft prop over the placed performance: what the performance prepares
 * once every action, stop and flight is resolved.
 * Parameter state: The performance.
 * Parameter props: The soft prop.
 * Returns: The solve.
 * When the prop is not soft.
 */
export function solveHumanPerformanceSoft(
  state: IHumanPerformanceState,
  { prop, grips: prepared }: IAutoMovieMotionHumanPerformanceState.IPropState,
): IAutoMovieMotionHumanPerformanceSoft.ISolved {
  const { subject, soft: domain, softSpan: span }: IAutoMovieMotionHumanProp =
    prop;
  if (domain === undefined) throw refuseRigid(state, subject);
  const dt: number = domain.solver.fixedStepDuration;
  const count: number = HumanPerformanceSoftBudget(subject, domain, state.end);
  const { seed, spans }: ReturnType<typeof prepareHumanSoftBoundarySeed> =
    prepareHumanSoftBoundarySeed(state, domain, span, count);
  const rims: ReturnType<typeof prepareHumanPerformanceSoftRims> =
    prepareHumanPerformanceSoftRims(seed);

  // Keep the authored order and bind each closure against its solved prefix.
  const windows: readonly IAutoMovieMotionHumanPerformanceState.IGrip[] = (
    prepared ?? collectHumanGrips(state, subject, prop)
  )
    .filter(
      (g: IAutoMovieMotionHumanPerformanceState.IGrip): boolean =>
        g.bone === undefined,
    )
    .map(
      (
        g: IAutoMovieMotionHumanPerformanceState.IGrip,
      ): IAutoMovieMotionHumanPerformanceState.IGrip => ({
        ...g,
        start: Math.max(0, g.start),
        end: Math.min(state.end, g.end),
      }),
    )
    .filter(
      (g: IAutoMovieMotionHumanPerformanceState.IGrip): boolean =>
        g.end >= g.start,
    );
  const handoff: ReturnType<typeof prepareHumanPerformanceCuffHandoff> | undefined =
    "lattice" in seed || seed.cuffHandoff === undefined
      ? undefined
      : prepareHumanPerformanceCuffHandoff(
          state,
          subject,
          seed,
          seed.cuffHandoff,
          rims,
          windows,
        );

  // The displayed bones of every person the domain or a grip names, read
  // before integrating (`prepareHumanSoftBoundaryBones`).
  const bones: HumanSoftBoundaryBoneReader =
    prepareHumanSoftBoundaryBones(state, seed, windows, count, dt);
  const socketOf: ReturnType<typeof prepareHumanSoftGripSockets> =
    prepareHumanSoftGripSockets(state, bones, windows);
  // The authored particles: a chosen material grip may not take one, and a
  // grip that holds one replaces its pin.
  const reserved: ReadonlySet<number> = new Set(
    seed.anchors.map(({ particle }: IAutoMovieSoftAnchor): number => particle),
  );
  const settlement: ISoftSettlement = prepareSettlement(
    state,
    seed,
    reserved,
    bones,
    dt,
    spans,
    windows,
    handoff,
  );
  const first: number = span === undefined ? 0 : 1;
  const particles: number = seed.rest.length / 3;
  const oneCandidate: boolean = particles - 2 * first === 1;
  for (const window of windows) {
    const place: (step: number) => IAutoMovieVector3 = socketOf(
      window.subject,
      window.side,
    );
    const k: number = Math.min(count, Math.round(window.start / dt));
    const chosen: number | undefined = window.materialParticle;
    if (chosen !== undefined) {
      admitMaterialParticle(chosen, particles, first, reserved);
      admitMaterialContact(chosen, settlement.at(k), place(k));
    }
    const particle: number = chosen ?? (
      oneCandidate ? first : nearest(settlement.at(k), place(k), first)
    );
    settlement.hold({
      particle,
      person: window.subject,
      side: window.side,
      start: window.start,
      end: window.end,
      place,
    });
  }
  return {
    dt,
    ...settlement.finish(count),
    ...(rims === undefined ? {} : { rims }),
  };
}
