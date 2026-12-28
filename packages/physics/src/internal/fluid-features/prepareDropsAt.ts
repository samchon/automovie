import type {
  IAutoMovieFluidDomain,
  IAutoMovieFluidDrops,
  IAutoMovieFluidState,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import { answerWith } from "../findings/answerWith";
import { createFinding } from "../findings/createFinding";
import { prepareFluidDrops } from "../fluid-drops/prepareFluidDrops";
import { fluidDomainStep } from "../fluid-solver/fluidDomainStep";
import { prepareFluidDomainReplay } from "../fluid-solver/prepareFluidDomainReplay";
import { STEP_HISTORY_BYTES } from "../step-history/STEP_HISTORY_BYTES";

/** Bind the drops of a domain to seconds of its clock, and tell a second at which they are not solved. */
export function prepareDropsAt(
  domain: IAutoMovieFluidDomain,
): (
  elapsed: number,
) => IAutoMovieStagingResult<IAutoMovieFluidDrops, IAutoMovieFluidDrops> {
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
  const depthAt = (cell: number, birthTime: number): number => {
    const birthStep: number = fluidDomainStep(domain, birthTime);
    const slot: number | undefined = emitterCellSlot.get(cell);
    if (slot === undefined) return replay(birthStep).depth[cell]!;
    let entry: Float64Array | undefined = birthDepths.get(birthStep);
    if (entry === undefined) {
      const depth: readonly number[] = replay(birthStep).depth;
      entry = new Float64Array(emitterCount);
      for (let k: number = 0; k < emitterCount; ++k)
        entry[k] = depth[uniqueEmitterCells[k]!]!;
      if (birthDepths.size >= maxBirthEntries) {
        const oldest: number | undefined = birthDepths.keys().next().value;
        if (oldest !== undefined) birthDepths.delete(oldest);
      }
      birthDepths.set(birthStep, entry);
    }
    return entry[slot]!;
  };
  const sample: (state: IAutoMovieFluidState) => IAutoMovieFluidDrops = prepareFluidDrops(
    domain,
    depthAt,
  );
  return (elapsed) => {
    const asked: number = fluidDomainStep(domain, elapsed);
    const state: IAutoMovieFluidState = replay(asked);
    const early: boolean = elapsed < 0;
    // A clock that ends stops at its last step, and a fluid that outgrows its numbers at the one before.
    const ends: boolean = state.step === domain.solver.maxSteps;
    return answerWith(
      sample(state),
      early || state.step < asked
        ? [createFinding(
            "AutoMoviePhysicsFluid.prepareDrops",
            "range",
            elapsed,
            "a second from the begin of the fluid to its last step",
            early
              ? `Second ${elapsed} lies before the fluid "${domain.id}" begins. Its drops are those of the begin.`
              : `The fluid "${domain.id}" is solved up to second ${state.time}, ${ends ? "the last step of its clock" : "behind which no number holds it"}. Its drops at second ${elapsed} are those of there.`,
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
