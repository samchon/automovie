import type {
  IAutoMovieFluidDomain,
  IAutoMovieFluidDrops,
  IAutoMovieFluidState,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import { answerWith } from "../findings/answerWith";
import { createFinding } from "../findings/createFinding";
import { prepareFluidDrops } from "../fluid-drops/prepareFluidDrops";
import type { IFluidReplay } from "../fluid-solver/IFluidReplay";
import { advanceFluidReplay } from "../fluid-solver/advanceFluidReplay";
import { fluidDomainStep } from "../fluid-solver/fluidDomainStep";
import { prepareFluidDomainReplay } from "../fluid-solver/prepareFluidDomainReplay";
import { STEP_HISTORY_BYTES } from "../step-history/STEP_HISTORY_BYTES";

/** Bind the drops of a domain to seconds of its clock, and tell a second at which they are not solved. */
export function prepareDropsAt(
  domain: IAutoMovieFluidDomain,
): (
  elapsed: number,
) => IAutoMovieStagingResult<IAutoMovieFluidDrops, IAutoMovieFluidDrops> {
  const read = domain.emitters.length === 0 ? prepareEmptyDrops(domain) : prepareEmittedDrops(domain);
  return (elapsed) => {
    const asked: number = fluidDomainStep(domain, elapsed);
    const drops = read(asked);
    const early: boolean = elapsed < 0;
    const ends: boolean = drops.step === domain.solver.maxSteps;
    return answerWith(
      drops,
      early || drops.step < asked
        ? [createFinding(
            "AutoMoviePhysicsFluid.prepareDrops",
            "range",
            elapsed,
            "a second from the begin of the fluid to its last step",
            early
              ? `Second ${elapsed} lies before the fluid "${domain.id}" begins. Its drops are those of the begin.`
              : `The fluid "${domain.id}" is solved up to second ${drops.time}, ${ends ? "the last step of its clock" : "behind which no number holds it"}. Its drops at second ${elapsed} are those of there.`,
            early
              ? "Ask from second 0 on."
              : ends
                ? "Raise the last step of its solver, or ask an earlier second."
                : "Shorten the step of its solver, or lower what flows in.",
          )]
        : [],
    );
  };
}

function prepareEmptyDrops(domain: IAutoMovieFluidDomain): (step: number) => IAutoMovieFluidDrops {
  const { columns, rows } = domain.grid;
  const { maxSteps, fixedStepDuration } = domain.solver;
  // An empty particle list still reports numerical stops. Only the furthest reachable step matters.
  let end: number = maxSteps;
  let reached: number = 0;
  let replay: IFluidReplay | undefined;
  return (asked) => {
    let step: number = Math.min(asked, end);
    if (step > reached) {
      replay ??= {
        step: 0,
        stationary: Infinity,
        depth: Float64Array.from(domain.depth),
        velocityX: new Float64Array((columns + 1) * rows),
        velocityZ: new Float64Array(columns * (rows + 1)),
        volume: null,
        drainVolume: 0,
        sourceVolume: 0,
        outflowVolume: 0,
      };
      reached = advanceFluidReplay(domain, replay, step);
      if (reached < step) {
        step = reached;
        end = reached;
      }
      if (reached >= replay.stationary) reached = end;
      if (reached === end) replay = undefined;
    }
    return { step, time: step * fixedStepDuration, particles: [] };
  };
}

function prepareEmittedDrops(domain: IAutoMovieFluidDomain): (step: number) => IAutoMovieFluidDrops {
  const replay: (step: number) => IAutoMovieFluidState = prepareFluidDomainReplay(
    domain,
  );
  const { columns } = domain.grid;
  const uniqueEmitterCells: number[] = [];
  const emitterCellSlot: Map<number, number> = new Map();
  for (let i: number = 0; i < domain.emitters.length; ++i) {
    const em = domain.emitters[i]!;
    const cell: number = em.row * columns + em.column;
    if (!emitterCellSlot.has(cell)) {
      emitterCellSlot.set(cell, uniqueEmitterCells.length);
      uniqueEmitterCells.push(cell);
    }
  }
  const emitterCount: number = uniqueEmitterCells.length;
  const maxBirthEntries: number = emitterCount > 0
    ? Math.max(16, Math.floor(STEP_HISTORY_BYTES / (16 * (emitterCount * 8 + 64))))
    : 0;
  const birthDepths: Map<number, Float64Array> = new Map();
  let earlier: number | undefined;
  const depthAt = (cell: number, birthTime: number): number => {
    const birthStep: number = fluidDomainStep(domain, birthTime);
    const slot: number | undefined = emitterCellSlot.get(cell);
    if (slot === undefined) return replay(birthStep).depth[cell]!;
    let entry: Float64Array | undefined = birthDepths.get(birthStep);
    if (entry === undefined) {
      const depth: readonly number[] = replay(birthStep).depth;
      if (birthDepths.size >= maxBirthEntries) {
        const oldest: number = birthDepths.keys().next().value!;
        // A backward seek before the retained window must not displace
        // every subsequent birth when playback resumes in forward order.
        const victim: number = earlier ?? oldest;
        earlier = birthStep < oldest ? birthStep : undefined;
        entry = birthDepths.get(victim)!;
        birthDepths.delete(victim);
      } else {
        entry = new Float64Array(emitterCount);
      }
      for (let k: number = 0; k < emitterCount; ++k)
        entry[k] = depth[uniqueEmitterCells[k]!]!;
      birthDepths.set(birthStep, entry);
    }
    return entry[slot]!;
  };
  const sample: (state: IAutoMovieFluidState) => IAutoMovieFluidDrops = prepareFluidDrops(
    domain,
    depthAt,
  );
  return (asked) => sample(replay(asked));
}
