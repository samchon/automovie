import { expressionAffect as expressionAffectLaw } from "../perform/expression/expressionAffect";
import { expressionBreath as expressionBreathLaw } from "../perform/expression/expressionBreath";
import type {
  IAutoMovieMotionHumanBreath,
  IAutoMovieMotionHumanExpression,
  IAutoMovieMotionHumanLayer,
} from "@automovie/interface";

/**
 * An overlay: what the body's own signals add to any whole-body action, as
 * additive layers over the trunk, shoulders, head and face rather than goals of
 * the hands or feet. Affect is a display on a clock (a laugh, a sigh, a yawn, a
 * cough); breath is the continuous rhythm of the chest.
 *
 * Both methods are layer builders, not chain actions: each returns an
 * `IAutoMovieMotionHumanLayer` that a performance lays over the actions it
 * spans, so the family has no `Chain` parameter and the runtime namespace holds
 * plain functions. The layer writes joint angles, so every planted or gripping
 * limb goal stays where it is.
 *
 * Laws and helpers, each the shipped function under the family name:
 *
 * - `affect`: The affect displays as one layer: each display added over the body
 *   at its film second for its length, by {@link Affect.layer}.
 * - `breath`: The breathing layer: the chest, the upper chest and the lumbar
 *   spine extend and the shoulder girdles rise a little with each inhalation,
 *   by {@link Breath.layer}.
 *
 * A member here is the shipped law, preset or row itself, typed by its public
 * contract and never wrapped, so its parameters, units, frames and refusals are
 * those its own comment states. The family's shared model and each law's
 * parameters are declared by {@link IAutoMovieMotionHumanExpression} in
 * `@automovie/interface`.
 */
export namespace AutoMovieMotionHumanExpression {
  /**
   * The affect displays as one layer: each display added over the body at its
   * film second for its length, by {@link Affect.layer}.
   *
   * @param params The displays.
   * @returns The layer that adds the displays.
   * @throws {AutoMovieMotionHumanRefusal} For a display whose length is not
   *   above the display's floor (0 s, more for a sneeze or a gasp).
   */
  export const affect: (
    params: IAutoMovieMotionHumanExpression.IAffect,
  ) => IAutoMovieMotionHumanLayer = expressionAffectLaw;

  /**
   * The breathing layer: the chest, the upper chest and the lumbar spine extend
   * and the shoulder girdles rise a little with each inhalation, by
   * {@link Breath.layer}.
   *
   * @param params The rate and the exertion bouts; the defaults when absent.
   * @returns The layer that breathes.
   */
  export const breath: (
    params?: IAutoMovieMotionHumanBreath.IOptions,
  ) => IAutoMovieMotionHumanLayer = expressionBreathLaw;
}
