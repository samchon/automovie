import type {
  AutoMovieMotionHumanActionKey,
  IAutoMovieMotionHumanStyle,
} from "@automovie/interface";

import { reaches as humanPerformanceStyleReaches } from "../internal/human-performance-reading/human-performance-style/reaches";

/**
 * Read how a performer's persistent movement style reaches one action.
 *
 * A performance applies `IAutoMovieMotionHumanPerformer.style` the same way
 * when it places the action: a preference fills its family's own free control
 * only where the action's parameters leave it unset. The report describes the
 * action's parameters. The law governs how those parameters affect the channels
 * available at entry.
 *
 * @example
 *   // A loose, free-flowing character, practiced at walking only.
 *   const mara: IAutoMovieMotionHumanPerformer = {
 *     subject: "mara",
 *     body,
 *     at: { x: 0, y: 0, z: 0 },
 *     yaw: 0,
 *     proficiency: { type: "level", level: "amateur" },
 *     skills: { walk: { type: "level", level: "elite" } },
 *     style: { seed: "mara", armSwing: 1.6, effort: { flow: -0.5 } },
 *   };
 *   AutoMovieMotionHumanStyle.reaches(
 *     "walk",
 *     { to, armSwing: 0 },
 *     {
 *       armSwing: 1.6,
 *       effort: { flow: -0.5 },
 *     },
 *   );
 *   // [{ type: "inactive", preference: "armSwing", reason: "explicit" },
 *   //  { type: "inactive", preference: "effort", reason: "unsupported" }]
 */
export namespace AutoMovieMotionHumanStyle {
  /**
   * Report, for each preference the style states, whether it fills the action's
   * own control or why it does not: the action sets that control itself
   * (`explicit`), or the family has no such free control (`unsupported`).
   *
   * @param family The action's family: its own name, or the family a registered
   *   row belongs to.
   * @param params The action's parameters as authored, after a row's fixed
   *   values.
   * @param style The performer's style. Its seed affects variation draws and
   *   has no entry in this report.
   * @returns One entry per stated preference, `armSwing` before `effort`.
   *   `effort` applies if at least one of its stated factors fills an unset
   *   action factor. An Effort with no stated factors has no entry.
   */
  export function reaches(
    family: AutoMovieMotionHumanActionKey,
    params: object,
    style: IAutoMovieMotionHumanStyle,
  ): IAutoMovieMotionHumanStyle.IReach[] {
    return humanPerformanceStyleReaches(family, params, style);
  }
}
