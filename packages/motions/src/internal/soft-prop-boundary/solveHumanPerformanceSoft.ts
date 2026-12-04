import {
  AutoMovieEngineFilmTolerance,
  AutoMovieEngineSoftBody,
  AutoMovieEngineVector3,
} from "@automovie/engine";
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

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import {
  readHumanSoftHeldAnchors,
} from "../../internal/soft-prop-display/readHumanSoftHeldAnchors";
import type {
  IHumanSoftGripAnchor,
} from "../../internal/soft-prop-boundary/IHumanSoftGripAnchor";
import type {
  HumanSoftBoundaryBoneReader,
} from "../../internal/soft-prop-boundary/HumanSoftBoundaryBoneReader";
import {
  prepareHumanSoftBoundaryBones,
} from "../../internal/soft-prop-boundary/prepareHumanSoftBoundaryBones";
import {
  selectHumanSoftGripOwners,
} from "../../internal/soft-prop-boundary/selectHumanSoftGripOwners";
import {
  prepareHumanSoftGripSockets,
} from "../../internal/soft-prop-boundary/prepareHumanSoftGripSockets";
import {
  prepareHumanSoftBoundarySeed,
} from "../../internal/soft-prop-boundary/prepareHumanSoftBoundarySeed";
import {
  createHumanSoftBoundaryRest,
} from "../../internal/soft-prop-boundary/createHumanSoftBoundaryRest";
import { HumanPerformanceSoftBudget } from "../human-performance-reading/HumanPerformanceSoftBudget";
import { collectHumanGrips } from "../prop-custody/collectHumanGrips";
import { prepareHumanPerformanceCuffHandoff } from "../human-performance-reading/prepareHumanPerformanceCuffHandoff";
import { prepareHumanPerformanceSoftBoundary } from "./prepareHumanPerformanceSoftBoundary";
import { prepareHumanPerformanceSoftRims } from "../human-performance-reading/prepareHumanPerformanceSoftRims";
import { refuseRigidHumanPerformanceProp as refuseRigid } from "../human-performance-reading/refuseRigidHumanPerformanceProp";
import { uniqueHumanPerformanceSoftHands as hands } from "../human-performance-reading/uniqueHumanPerformanceSoftHands";

/*
 * Solve a soft prop over the placed performance: what the performance prepares
 * once every action, stop and flight is resolved.
 * Parameter state: The performance.
 * Parameter props: The soft prop.
 * Returns: The solve.
 * When the prop is not soft.
 */
export function solveHumanPerformanceSoft(
  state: IAutoMovieMotionHumanPerformanceState,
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
  const settlement: ISoftSettlement = prepareSettlement(
    state,
    seed,
    bones,
    dt,
    spans,
    windows,
    handoff,
  );
  const first: number = span === undefined ? 0 : 1;
  const particles: number = seed.rest.length / 3;
  const oneCandidate: boolean = particles - 2 * first === 1;
  let reserved: ReadonlySet<number> | undefined;
  for (const window of windows) {
    const place: (step: number) => IAutoMovieVector3 = socketOf(
      window.subject,
      window.side,
    );
    const k: number = Math.min(count, Math.round(window.start / dt));
    const chosen: number | undefined = window.materialParticle;
    if (chosen !== undefined) {
      reserved ??= new Set(
        seed.anchors.map(({ particle }: IAutoMovieSoftAnchor): number => particle),
      );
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

/** Keep explicit grips off domain anchors and model cord ends. */
function admitMaterialParticle(
  particle: number,
  count: number,
  first: number,
  reserved: ReadonlySet<number>,
): void {
  if (
    !Number.isInteger(particle) ||
    particle < first ||
    particle >= count - first ||
    reserved.has(particle)
  )
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "particle",
      value: particle,
      reason: "the particle is outside the soft domain or reserved for an authored attachment",
      fix: "select a free material particle instead of a fixed anchor or cord endpoint",
    });
}

/** Verify an explicit material grip at its native closure observation. */
function admitMaterialContact(
  particle: number,
  positions: Float64Array,
  hand: IAutoMovieVector3,
): void {
  const index: number = particle * 3;
  const gap: number = Math.hypot(
    positions[index]! - hand.x,
    positions[index + 1]! - hand.y,
    positions[index + 2]! - hand.z,
  );
  if (gap > AutoMovieEngineFilmTolerance.SITE)
    throw new AutoMovieMotionHumanRefusal({
      kind: "reach",
      axis: "particle",
      value: gap,
      feasible: {
        kind: "range",
        minimum: 0,
        maximum: AutoMovieEngineFilmTolerance.SITE,
        unit: "m",
      },
      reason: `material particle ${particle} is out of contact with the hand at closure`,
      fix: "bring the displayed grip socket to the selected particle before closing",
    });
}

/*
 * What a simulation gives: the hands that bear the prop, and the positions and
 * the loads by step.
 */
type ISimulated = Pick<
  IAutoMovieMotionHumanPerformanceSoft.ISolved,
  "hands" | "steps" | "loads"
>;

/*
 * The particle nearest a hand's socket. A double-ended model cord keeps both
 * attachments when a hand holds it.
 */
function nearest(
  positions: Float64Array,
  socket: IAutoMovieVector3,
  first: number,
): number {
  const end: number = positions.length / 3 - first;
  let found: number = first;
  let best: number = Infinity;
  for (let p: number = first; p < end; ++p) {
    const d: number = Math.hypot(
      positions[p * 3]! - socket.x,
      positions[p * 3 + 1]! - socket.y,
      positions[p * 3 + 2]! - socket.z,
    );
    if (d < best) {
      best = d;
      found = p;
    }
  }
  return found;
}

/* Bind each grip against the settled prefix that precedes its close. */
function prepareSettlement(
  state: IAutoMovieMotionHumanPerformanceState,
  seed: IAutoMovieMotionHumanProp.ISoftDomain,
  bones: HumanSoftBoundaryBoneReader,
  dt: number,
  spans: ReturnType<typeof prepareHumanSoftBoundarySeed>["spans"],
  windows: readonly IAutoMovieMotionHumanPerformanceState.IGrip[],
  handoff: ReturnType<typeof prepareHumanPerformanceCuffHandoff> | undefined,
): ISoftSettlement {
  const prepareBoundary: ReturnType<typeof prepareHumanPerformanceSoftBoundary> =
    prepareHumanPerformanceSoftBoundary(state, seed, bones, dt, spans, handoff);
  const grips: IHumanSoftGripAnchor[] = [];
  const gripped: Set<number> = new Set();
  const possible: readonly IAutoMovieMotionHumanPerformanceSoft.IHand[] = hands([
    ...windows.map(
      ({ subject, side }): IAutoMovieMotionHumanPerformanceSoft.IHand => ({
        person: subject,
        side,
      }),
    ),
    ...readHumanSoftHeldAnchors(seed),
  ]);
  const handSlots: Record<AutoMovieHumanSide, Map<string, number>> = {
    left: new Map(),
    right: new Map(),
  };
  for (const [index, { person, side }] of possible.entries())
    handSlots[side].set(person, index);
  const authored: ReadonlySet<number> = new Set(
    seed.anchors.map(({ particle }: IAutoMovieSoftAnchor): number => particle),
  );
  let domain: IAutoMovieMotionHumanProp.ISoftDomain = seed;
  let held: readonly IAutoMovieMotionHumanPerformanceSoft.IHandAnchor[] =
    readHumanSoftHeldAnchors(domain);
  let begin:
    | ReturnType<typeof AutoMovieEngineSoftBody.prepareStepSoftBodyWithBoundaries>
    | undefined;
  let run: AutoMovieEngineSoftBody.ISoftBodyBoundaryIntegration | undefined;
  let initial: IAutoMovieSoftBodyBoundarySample | undefined;
  const steps: Float64Array[] = [];
  const loads: (IAutoMovieVector3 | undefined)[][] = [[]];

  function restart(): void {
    run = undefined;
    initial = undefined;
    steps.length = 0;
    loads.length = 1;
  }

  function advance(target: number, keepPrevious: boolean): void {
    if (target < steps.length - 1) restart();
    if (target < steps.length) return;
    const boundary: ReturnType<typeof prepareBoundary> =
      prepareBoundary(domain.anchors);
    if (initial === undefined) {
      initial = boundary(
        0,
        selectHumanSoftGripOwners(grips, 0),
      );
      steps.push(
        new Float64Array(createHumanSoftBoundaryRest(domain, initial)),
      );
    }
    if (target === 0) return;
    run ??= (begin ??= AutoMovieEngineSoftBody.prepareStepSoftBodyWithBoundaries(
      domain,
    ))(initial);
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
        for (const { particle, person, side } of [...active, ...held]) {
          if (handoff !== undefined && index >= handoff.step && handoff.targets.has(particle))
            continue;
          const force: IAutoMovieVector3 | undefined = borne[particle];
          if (force === undefined) continue;
          const slot: number = handSlots[side].get(person)!;
          const before: IAutoMovieVector3 | undefined = row[slot];
          row[slot] =
            before === undefined ? force : AutoMovieEngineVector3.add(before, force);
        }
        loads.push(row);
      },
    };
    while (run.step < target) {
      const next: number = run.step + 1;
      active = selectHumanSoftGripOwners(grips, next * dt);
      run.advance(
        boundary(next, active),
        observer,
        keepPrevious && next === target,
      );
    }
  }

  return {
    at: (step: number): Float64Array => {
      advance(step, true);
      return steps[step]!;
    },
    hold: (grip: IHumanSoftGripAnchor): void => {
      const particle: number = grip.particle;
      const replacing: boolean = authored.has(particle) && !gripped.has(particle);
      gripped.add(particle);
      grips.push(grip);
      if (replacing) {
        // A replaced authored anchor changes the rest and every prior boundary.
        domain = {
          ...domain,
          anchors: domain.anchors.filter(
            (anchor: IAutoMovieSoftAnchor): boolean => anchor.particle !== particle,
          ),
        };
        held = readHumanSoftHeldAnchors(domain);
        begin = undefined;
        restart();
        return;
      }
      const time: number = (steps.length - 1) * dt;
      if (grip.start <= time && time < grip.end) {
        if (run === undefined) restart();
        else {
          // Rounding can put a close at an already observed step. Re-solve
          // that step with the new owner before the next observation.
          run.rewind();
          steps.pop();
          loads.pop();
        }
      }
    },
    finish: (step: number): ISimulated => {
      advance(step, false);
      const bearing: readonly IAutoMovieMotionHumanPerformanceSoft.IHand[] = hands([
        ...grips,
        ...held,
      ]);
      const indices: number[] = bearing.map(
        ({ person, side }): number => handSlots[side].get(person)!,
      );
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

/* An integration and the grip observations that can revise its last step. */
interface ISoftSettlement {
  at(step: number): Float64Array;
  hold(grip: IHumanSoftGripAnchor): void;
  finish(step: number): ISimulated;
}
