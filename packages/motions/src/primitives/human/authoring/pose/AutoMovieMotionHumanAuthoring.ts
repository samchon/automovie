import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanAuthoring,
  IAutoMovieMotionHumanBinding,
  IAutoMovieMotionHumanComposition,
  IAutoMovieMotionHumanPartInput,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieResult,
} from "@automovie/interface";

import { compileHumanComposition } from "../../../../internal/motion-compiler/composition/compileHumanComposition";
import { extendHumanAuthoringContext } from "../../../../internal/part-composition/extendHumanAuthoringContext";
import { prepareHumanAuthoringResult } from "../../../../internal/part-composition/prepareHumanAuthoringResult";

/**
 * Declares how the parts of one action rest on each other.
 *
 * A template states its clock, base, parts and policy as one composition. The
 * compiler solves the parts in order and joins them. The example holds the
 * right index fingertip at a doorbell, then withdraws.
 *
 * @example
 *   const ring = AutoMovieMotionCompiler.human<"reach" | "press" | "release">({
 *     type: "human",
 *     timing: {
 *       type: "sequence",
 *       props: {
 *         phases: [
 *           { name: "reach", length: { type: "transport", reach: 0.5 }, event: false },
 *           { name: "press", length: 0.3, still: true },
 *           { name: "release", length: { type: "transport", reach: 0.5 } },
 *         ],
 *       },
 *     },
 *     base: { type: "entered", props: {} },
 *     parts: [{ type: "input", operation: "reachArm", index: 0 }],
 *     policy: { decisive: "press" },
 *   });
 */
export namespace AutoMovieMotionHumanAuthoring {
  /**
   * Prepare a composition that occurs once.
   *
   * Compile a composition that several occurrences share once with
   * `AutoMovieMotionCompiler.human` instead.
   *
   * @param context The performer's occurrence.
   * @param composition The action's clock, base, ordered parts and policy.
   * @param binding The operations and choices of this occurrence.
   * @returns The prepared motion, or the findings with the playable prefix.
   */
  export function prepareResult<Phase extends string, Alias extends string = never>(
    context: IAutoMovieMotionHumanActionContext,
    composition: IAutoMovieMotionHumanComposition<Phase, Alias>,
    binding?: IAutoMovieMotionHumanBinding<Phase, Alias>,
  ): IAutoMovieResult<
    IAutoMovieMotionHumanPrepared,
    IAutoMovieMotionError,
    IAutoMovieMotionHumanPrepared | null
  >;

  /**
   * Compose outcomes other commands already prepared into the motion a
   * template returns.
   *
   * Call it once, last, with every command's part. It joins data and samples
   * nothing. The tracks keep list order, the base's first, within three ranks:
   * the root's, then the trunk's and the head's, then the limbs', so each limb
   * closes on the body as it finally stands and a later track writes over an
   * earlier one of its rank. Events, contact windows, cues, inputs, the
   * wielded tool and variations gather in base and part order.
   *
   * Follows ozz-animation `744eb9d`, MIT, `runtime/animation.h`: tracks baked
   * to data once, in the order the sampling job reads them.
   *
   * @param context The template's context.
   * @param props The phases, the base and the parts.
   * @returns The prepared motion and its findings. The result retains playable
   *   parts through the first failed command, including any usable part of
   *   that command. Findings follow base and part order. A missing base
   *   leaves no motion.
   */
  export function prepareResult(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanAuthoring.IPrepareResult,
  ): IAutoMovieResult<
    IAutoMovieMotionHumanPrepared,
    IAutoMovieMotionError,
    IAutoMovieMotionHumanPrepared | null
  >;

  export function prepareResult<Phase extends string, Alias extends string = never>(
    context: IAutoMovieMotionHumanActionContext,
    declared:
      | IAutoMovieMotionHumanComposition<Phase, Alias>
      | IAutoMovieMotionHumanAuthoring.IPrepareResult,
    binding?: IAutoMovieMotionHumanBinding<Phase, Alias>,
  ): IAutoMovieResult<
    IAutoMovieMotionHumanPrepared,
    IAutoMovieMotionError,
    IAutoMovieMotionHumanPrepared | null
  > {
    return "type" in declared
      ? compileHumanComposition(declared)(context, binding)
      : prepareHumanAuthoringResult(context, declared);
  }

  /**
   * Solve an operation on the body that earlier parts moved.
   *
   * @param part The bound operation.
   * @param beneath The slots of the earlier parts, in application order.
   * @returns The operation over those parts.
   */
  export function over(
    part: IAutoMovieMotionHumanPartInput,
    beneath: readonly number[],
  ): IAutoMovieMotionHumanPartInput;

  /**
   * Bind a context over parts already prepared, so the next command reads the
   * body they carry.
   *
   * The parts join those the context already carries, above them. It
   * prepares nothing itself. Modeled on ozz-animation `744eb9d`,
   * `runtime/blending_job.h`: layers evaluated bottom first.
   *
   * @param context The context the parts are bound over.
   * @param beneath The parts beneath, bottom first.
   * @returns The context to pass to the next command.
   */
  export function over(
    context: IAutoMovieMotionHumanActionContext,
    beneath: readonly IAutoMovieMotionHumanPreparedPart[],
  ): IAutoMovieMotionHumanActionContext;

  export function over(
    ...args:
      | [part: IAutoMovieMotionHumanPartInput, beneath: readonly number[]]
      | [
          context: IAutoMovieMotionHumanActionContext,
          beneath: readonly IAutoMovieMotionHumanPreparedPart[],
        ]
  ): IAutoMovieMotionHumanPartInput | IAutoMovieMotionHumanActionContext {
    return "subject" in args[0]
      ? extendHumanAuthoringContext(
          args[0],
          args[1] as readonly IAutoMovieMotionHumanPreparedPart[],
        )
      : { ...args[0], over: args[1] as readonly number[] };
  }
}
