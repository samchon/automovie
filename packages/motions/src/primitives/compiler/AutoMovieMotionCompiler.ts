import type {
  IAutoMovieMotionEquine,
  IAutoMovieMotionLegged,
  IAutoMovieMotionMovementHitch,
  IAutoMovieMotionMovementLeggedPose,
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBinding,
  IAutoMovieMotionHumanComposition,
  IAutoMovieMotionHumanPerformance,
  IAutoMovieMotionHumanPlayback,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionPlan,
  IAutoMovieMotionProgram,
  IAutoMovieMotionProgramError,
  IAutoMovieResult,
} from "@automovie/interface";

import { compileMotionProgram } from "../../internal/motion-compiler/compileMotionProgram";
import { compileLeggedPoseKeys } from "../../internal/motion-compiler/movement/compileLeggedPoseKeys";
import { compileHumanComposition } from "../../internal/motion-compiler/composition/compileHumanComposition";
import { compileMotionFilm } from "../../internal/motion-compiler/film/compileMotionFilm";

/** Compile reusable motion declarations and bind their live inputs on demand. */
export namespace AutoMovieMotionCompiler {
  /** Fixed measurements on a signed axis, before a live occurrence is bound. */
  export type Measure =
    | { kind: "axis"; distance: number; direction: "positive" | "negative" }
    | { kind: "span"; width: number; side: "left" | "right" }
    | { kind: "radius"; diameter: number }
    | { kind: "turns"; halfTurns: number; toward: "left" | "right" }
    | { kind: "finish"; start: number; duration: number }
    | { kind: "plateau"; duration: number; transition: number }
    | { kind: "halfCycles"; cycles: number };

  /** Resolve signed distances, angular units and phase lengths from authored data. */
  export function measure(input: Measure): number {
    switch (input.kind) {
      case "axis":
        return input.direction === "positive" ? input.distance : -input.distance;
      case "span":
        return (input.side === "left" ? input.width : -input.width) / 2;
      case "radius":
        return input.diameter / 2;
      case "turns":
        return (input.toward === "left" ? input.halfTurns : -input.halfTurns) / 2;
      case "finish":
        return input.start + input.duration;
      case "plateau":
        return input.duration - 2 * input.transition;
      case "halfCycles":
        return 2 * input.cycles;
    }
  }

  /** Resolve the hold interval once on the action clock. */
  export function holdWindow(
    phases: Pick<IAutoMovieMotionEquine.IPhases, "start" | "entry" | "hold">,
  ): { start: number; end: number } {
    const start: number = phases.start + phases.entry;
    return { start, end: start + phases.hold };
  }

  /** Alternate a symmetric travel between its two physical stops. */
  export function alternatingStops(
    limit: number,
    index: number,
  ): { from: number; to: number } {
    const from: number = index % 2 === 0 ? limit : -limit;
    return { from, to: -from };
  }

  /** Resolve relative posture instants on the film clock, preserving input order. */
  export function schedulePoses(
    keys: readonly IAutoMovieMotionEquine.ScheduledKey[],
  ): IAutoMovieMotionLegged.IPoseKey[] {
    return keys.map(({ time, ...key }) => ({
      ...key,
      time: typeof time === "number"
        ? time
        : "to" in time
          ? (time.from + time.to) / 2
          : time.from + (time.wait ?? 0) + time.duration * (time.share ?? 1),
    }));
  }

  /** Assign successive rope passes equal durations in film seconds. */
  export function schedulePasses(
    start: number,
    duration: number,
    passes: readonly Omit<IAutoMovieMotionMovementHitch.IPass, "start" | "end">[],
  ): IAutoMovieMotionMovementHitch.IPass[] {
    return passes.map((step, index: number) => ({
      ...step,
      start: start + index * duration,
      end: start + (index + 1) * duration,
    }));
  }

  /**
   * Expand phase-relative poses or repeated steps into film-time keys.
   * This prepares the declaration only. It does not fit or play the pose.
   */
  export function leggedPose(
    phases: IAutoMovieMotionEquine.IPhases,
    program: IAutoMovieMotionEquine.PoseProgram,
  ): IAutoMovieMotionMovementLeggedPose {
    return compileLeggedPoseKeys(phases, program);
  }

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

  /**
   * Prepare a whole film of people and props once.
   *
   * The compiler gathers every performer, prop, entity and force, places the
   * actions on the film clock and solves what depends on one another together.
   * The playback it returns only reads. An operation without a service is
   * refused by name among the playback's errors, and the rest still plays.
   *
   * @param input The seed, the performers, the props and the composition.
   * @returns The playback of the prepared film.
   * @throws {Error} For structural errors, such as an unknown subject,
   *   colliding entity ids or a declared read cycle.
   */
  export function film(
    input: IAutoMovieMotionHumanPerformance.IInput,
  ): IAutoMovieMotionHumanPlayback {
    return compileMotionFilm(input);
  }
}
