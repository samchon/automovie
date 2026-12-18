import { AutoMovieCoreSoftBody, AutoMovieCoreVector3 } from "@automovie/core";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanPerformanceSoft,
  IAutoMovieMotionHumanPerformanceState,
  IAutoMovieMotionHumanProp,
  IAutoMovieSoftAnchor,
  IAutoMovieSoftBodyBoundarySample,
  IAutoMovieSoftBodyObserver,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { ICuffHandoff } from "../../human-performance-reading/prepare-human-performance-cuff-handoff/ICuffHandoff";
import { uniqueHumanPerformanceSoftHands as hands } from "../../human-performance-reading/uniqueHumanPerformanceSoftHands";
import type { IHumanPerformanceState } from "../../performance-state/IHumanPerformanceState";
import { readHumanSoftHeldAnchors } from "../../soft-prop-display/readHumanSoftHeldAnchors";
import type { HumanSoftBoundaryBoneReader } from "../HumanSoftBoundaryBoneReader";
import type { IHumanSoftGripAnchor } from "../IHumanSoftGripAnchor";
import { createHumanSoftBoundaryRest } from "../createHumanSoftBoundaryRest";
import { prepareHumanPerformanceSoftBoundary } from "../prepareHumanPerformanceSoftBoundary";
import { prepareHumanSoftBoundarySeed } from "../prepareHumanSoftBoundarySeed";
import { prepareHumanSoftGripOwners } from "../prepareHumanSoftGripOwners";
import type { ISimulated } from "./ISimulated";
import type { ISoftSettlement } from "./ISoftSettlement";

/**
 * Bind each grip against the settled prefix that precedes its close.
 *
 * The integration keeps its states in Core's step history. A grip found after
 * its first step was solved invalidates the settlement from that step, and one
 * that replaces an authored pin starts the settlement again.
 *
 * @param count The last step the settlement reads.
 */
export function prepareSettlement(
  state: IHumanPerformanceState,
  seed: IAutoMovieMotionHumanProp.ICompiledSoftDomain,
  authored: ReadonlySet<number>,
  bones: HumanSoftBoundaryBoneReader,
  dt: number,
  count: number,
  spans: NonNullable<ReturnType<typeof prepareHumanSoftBoundarySeed>["value"]>["spans"],
  windows: readonly IAutoMovieMotionHumanPerformanceState.IGrip[],
  handoff: ICuffHandoff | undefined,
): ISoftSettlement {
  const prepareBoundary: ReturnType<typeof prepareHumanPerformanceSoftBoundary> =
    prepareHumanPerformanceSoftBoundary(state, seed, bones, dt, spans, handoff);
  const grips: ReturnType<typeof prepareHumanSoftGripOwners> =
    prepareHumanSoftGripOwners(windows);
  const gripped: Set<number> = new Set();
  let held: readonly IAutoMovieMotionHumanPerformanceSoft.IHandAnchor[] =
    readHumanSoftHeldAnchors(seed);
  const possible: readonly IAutoMovieMotionHumanPerformanceSoft.IHand[] = hands([
    ...windows.map(
      ({ subject, side }): IAutoMovieMotionHumanPerformanceSoft.IHand => ({
        person: subject,
        side,
      }),
    ),
    ...held,
  ]);
  const handSlots: Record<AutoMovieHumanSide, Map<string, number>> = {
    left: new Map(),
    right: new Map(),
  };
  for (const [index, { person, side }] of possible.entries())
    handSlots[side].set(person, index);
  let domain: IAutoMovieMotionHumanProp.ICompiledSoftDomain = seed;
  // The declared anchors bind once per declaration epoch: at preparation and
  // again only when a grip replaces an authored pin (MuJoCo keeps the model
  // apart from its saved integration state, engine_support.c mj_getState).
  let bound: ReturnType<typeof prepareBoundary> = prepareBoundary(
    domain.anchors,
  );
  function prepareRun(): ReturnType<typeof AutoMovieCoreSoftBody.prepareStepSoftBodyWithBoundaries> {
    return AutoMovieCoreSoftBody.prepareStepSoftBodyWithBoundaries(
      domain,
      null,
      [],
      { steps: count },
    );
  }
  let begin: ReturnType<typeof prepareRun> = prepareRun();
  let run: AutoMovieCoreSoftBody.ISoftBodyBoundaryIntegration | undefined;
  let initial: IAutoMovieSoftBodyBoundarySample | undefined;
  // What the performance shows: each settled step's positions and hand loads.
  const steps: Float64Array[] = [];
  const loads: (IAutoMovieVector3 | undefined)[][] = [[]];

  /** Drop what was settled from a step on. */
  function invalidate(from: number): void {
    if (from >= steps.length) return;
    steps.length = from;
    loads.length = Math.max(1, from);
    if (from > 0) run?.invalidate(from);
    else {
      run = undefined;
      initial = undefined;
    }
  }

  function advance(target: number): void {
    if (target < steps.length) return;
    const boundary: ReturnType<typeof prepareBoundary> = bound;
    if (initial === undefined) {
      initial = boundary(
        0,
        grips.at(0),
      );
      steps.push(
        new Float64Array(createHumanSoftBoundaryRest(domain, initial)),
      );
    }
    if (target === 0) return;
    run ??= begin(initial);
    let active: readonly IHumanSoftGripAnchor[] = [];
    const observer: IAutoMovieSoftBodyObserver = {
      step: (
        index: number,
        positions: Float64Array<ArrayBufferLike>,
        _velocities: Float64Array<ArrayBufferLike>,
        borne: readonly (IAutoMovieVector3 | undefined)[],
      ): void => {
        steps.push(new Float64Array(positions));
        const row: (IAutoMovieVector3 | undefined)[] = new Array<
          IAutoMovieVector3 | undefined
        >(possible.length).fill(undefined);
        // Read the two bearing sets in order without copying the anchors
        // into a new array at every integration step.
        for (let i: number = 0; i < active.length + held.length; ++i) {
          const { particle, person, side }: IHumanSoftGripAnchor | IAutoMovieMotionHumanPerformanceSoft.IHandAnchor = i < active.length
            ? active[i]!
            : held[i - active.length]!;
          if (
            handoff !== undefined && index >= handoff.step && handoff.targets.has(particle)
          )
            continue;
          const force: IAutoMovieVector3 | undefined = borne[particle];
          if (force === undefined) continue;
          const slot: number = handSlots[side].get(person)!;
          const before: IAutoMovieVector3 | undefined = row[slot];
          row[slot] =
            before === undefined ? force : AutoMovieCoreVector3.add(before, force);
        }
        loads.push(row);
      },
    };
    while (run.step < target) {
      const next: number = run.step + 1;
      active = grips.at(next * dt);
      // Steps between a kept state and the settled end are already recorded.
      run.advance(
        boundary(next, active),
        next < steps.length ? null : observer,
      );
    }
  }

  return {
    at: (step: number): Float64Array => {
      advance(step);
      return steps[step]!;
    },
    hold: (grip: IHumanSoftGripAnchor): void => {
      const particle: number = grip.particle;
      const replacing: boolean = authored.has(particle) && !gripped.has(particle);
      gripped.add(particle);
      grips.add(grip);
      if (replacing) {
        // A replaced authored anchor changes the rest and every prior boundary.
        domain = {
          ...domain,
          anchors: domain.anchors.filter(
            (anchor: IAutoMovieSoftAnchor): boolean => anchor.particle !== particle,
          ),
        };
        held = readHumanSoftHeldAnchors(domain);
        bound = prepareBoundary(domain.anchors);
        begin = prepareRun();
        invalidate(0);
        return;
      }
      // The first step whose film second the grip holds.
      let first: number = Math.ceil(grip.start / dt);
      while (first > 0 && (first - 1) * dt >= grip.start) --first;
      while (first * dt < grip.start) ++first;
      if (first * dt < grip.end) invalidate(first);
    },
    finish: (step: number): ISimulated => {
      advance(step);
      const bearing: readonly IAutoMovieMotionHumanPerformanceSoft.IHand[] = hands([
        ...grips.entries,
        ...held,
      ]);
      const indices: number[] = bearing.map(
        ({ person, side }): number => handSlots[side].get(person)!,
      );
      // Accepted hands normally retain the declared slot order. Only a
      // rejected grip or replaced pin can require compacting the history.
      if (
        indices.length === possible.length && indices.every((
        slot: number,
        i: number,
      ): boolean => slot === i)
      )
        return { hands: bearing, steps, loads };
      for (let k: number = 1; k < loads.length; ++k) {
        const before: (IAutoMovieVector3 | undefined)[] = loads[k]!;
        loads[k] = indices.map(
          (index: number): IAutoMovieVector3 | undefined => before[index],
        );
      }
      return { hands: bearing, steps, loads };
    },
  };
}
