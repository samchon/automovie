import type {
  AutoMovieMotionHumanActionKey,
  IAutoMovieMotionHumanEffort,
  IAutoMovieMotionHumanPerformer,
  IAutoMovieMotionHumanSkill,
  IAutoMovieMotionHumanStyle,
} from "@automovie/interface";

import { HumanSkill } from "../../skill/internal/HumanSkill";

/*
 * A performer's persistent style and family skill at one placed action. The
 * style fills only the free controls a family already honours and only where
 * the resolved parameters leave them unset, so a registered row's fixed value
 * and the author's explicit value both win. The family skill replaces the
 * performer's proficiency for that action alone; the subject and action
 * random streams keep the performer's seed, which every skill shares.
 */
export namespace HumanPerformanceStyle {
  /*
   * The resolved parameters with the style's preferences filled in.
   */
  export function params(
    family: AutoMovieMotionHumanActionKey,
    resolved: object,
    style: IAutoMovieMotionHumanStyle | undefined,
  ): object {
    if (style === undefined) return resolved;
    let out: Record<string, unknown> | undefined;
    for (const reach of reaches(family, resolved, style)) {
      if (reach.type !== "applied") continue;
      out ??= { ...resolved };
      if (reach.preference === "armSwing") out.armSwing = style.armSwing;
      else {
        const effort: IAutoMovieMotionHumanEffort.IEffort = {
          ...(resolved as IEffortParams).effort,
        };
        for (const factor of FACTORS) {
          const preference: number | undefined = style.effort?.[factor];
          if (preference !== undefined && effort[factor] === undefined)
            effort[factor] = preference;
        }
        out.effort = effort;
      }
    }
    return out ?? resolved;
  }

  /*
   * Whether each preference the style states reaches an action, and why not.
   */
  export function reaches(
    family: AutoMovieMotionHumanActionKey,
    resolved: object,
    style: IAutoMovieMotionHumanStyle,
  ): IAutoMovieMotionHumanStyle.IReach[] {
    const out: IAutoMovieMotionHumanStyle.IReach[] = [];
    if (style.armSwing !== undefined)
      out.push(
        GAITS.has(family)
          ? (resolved as IGaitParams).armSwing === undefined
            ? { type: "applied", preference: "armSwing" }
            : { type: "inactive", preference: "armSwing", reason: "explicit" }
          : { type: "inactive", preference: "armSwing", reason: "unsupported" },
      );
    const effort: IAutoMovieMotionHumanStyle.IEffort | undefined = style.effort;
    if (
      effort !== undefined &&
      FACTORS.some((factor): boolean => effort[factor] !== undefined)
    )
      out.push(
        family === "gesture"
          ? FACTORS.some(
              (factor: keyof IAutoMovieMotionHumanStyle.IEffort): boolean =>
                effort[factor] !== undefined &&
                (resolved as IEffortParams).effort?.[factor] === undefined,
            )
            ? { type: "applied", preference: "effort" }
            : { type: "inactive", preference: "effort", reason: "explicit" }
          : { type: "inactive", preference: "effort", reason: "unsupported" },
      );
    return out;
  }

  /*
   * The skill one family's action is performed with.
   */
  export function skill(
    performer: IAutoMovieMotionHumanPerformer,
    family: AutoMovieMotionHumanActionKey,
    base: IAutoMovieMotionHumanSkill,
  ): IAutoMovieMotionHumanSkill {
    const own: IAutoMovieMotionHumanPerformer["proficiency"] | undefined =
      performer.skills?.[family];
    return own === undefined ? base : HumanSkill.resolve(own, base.seed);
  }
}

/*
 * The families whose own `armSwing` a style fills.
 */
const GAITS: ReadonlySet<AutoMovieMotionHumanActionKey> =
  new Set<AutoMovieMotionHumanActionKey>(["walk", "run"]);

/*
 * The Effort factors a style fills.
 */
const FACTORS: readonly (keyof IAutoMovieMotionHumanStyle.IEffort)[] = [
  "weight",
  "space",
  "flow",
];

/*
 * The gait control a style fills.
 */
interface IGaitParams {
  armSwing?: number;
}

/*
 * The gesture control a style fills.
 */
interface IEffortParams {
  effort?: IAutoMovieMotionHumanEffort.IEffort;
}
