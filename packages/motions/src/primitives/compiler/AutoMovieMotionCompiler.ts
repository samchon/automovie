import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBinding,
  IAutoMovieMotionHumanComposition,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionPlan,
  IAutoMovieMotionProgram,
  IAutoMovieMotionProgramError,
  IAutoMovieResult,
} from "@automovie/interface";

import { compileMotionProgram } from "../../internal/motion-compiler/compileMotionProgram";
import { compileHumanComposition } from "../../internal/motion-compiler/composition/compileHumanComposition";

/** Compile reusable motion declarations and bind their live inputs on demand. */
export namespace AutoMovieMotionCompiler {
  /**
   * Admit a forest of data declarations and select ordered dependencies.
   *
   * Shared definition objects are copied once. Each call introduces its own
   * parameter scope. Compilation never invokes a motion law or a live binding.
   *
   * @param program Ordered roots, with the requested slots of each definition.
   * @returns A reusable plan or independent structural findings in source order.
   */
  export function compile(
    program: IAutoMovieMotionProgram,
  ): IAutoMovieResult<IAutoMovieMotionPlan, IAutoMovieMotionProgramError, null> {
    return compileMotionProgram(program);
  }

  /**
   * Prepare the ordered commands of a human action without fitting a pose.
   *
   * Compilation copies plain declaration data in enumerable own property order.
   * Each call of the returned function binds its own context, prepared parts,
   * clocks and phase length overrides. Existing prepared outcomes retain their
   * original identity and findings.
   *
   * @param program The action's clock, base, ordered parts and composition policy.
   * @returns A preparation function reporting invalid references before timing,
   *   timing failures before the base, and any playable prefix on part refusal.
   */
  export function human<Phase extends string, Alias extends string = never>(
    program: IAutoMovieMotionHumanComposition<Phase, Alias>,
  ): (
    context: IAutoMovieMotionHumanActionContext,
    binding?: IAutoMovieMotionHumanBinding<Phase, Alias>,
  ) => IAutoMovieResult<
    IAutoMovieMotionHumanPrepared,
    IAutoMovieMotionError,
    IAutoMovieMotionHumanPrepared | null
  > {
    return compileHumanComposition(program);
  }
}
