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
    const swings: boolean =
      reachArmSwing(family, resolved, style)?.type === "applied";
    const moves: boolean =
      reachEffort(family, resolved, style)?.type === "applied";
    if (!swings && !moves) return resolved;
    return {
      ...resolved,
      ...(swings ? { armSwing: style.armSwing } : {}),
      ...(moves
        ? { effort: preferred((resolved as IEffortParams).effort, style) }
        : {}),
    };
  }

  /*
   * Whether each preference the style states reaches an action, and why not.
   */
  export function reaches(
    family: AutoMovieMotionHumanActionKey,
    resolved: object,
    style: IAutoMovieMotionHumanStyle,
  ): IAutoMovieMotionHumanStyle.IReach[] {
    const swing: IAutoMovieMotionHumanStyle.IReach | undefined = reachArmSwing(
      family,
      resolved,
      style,
    );
    const effort: IAutoMovieMotionHumanStyle.IReach | undefined = reachEffort(
      family,
      resolved,
      style,
    );
    return [
      ...(swing === undefined ? [] : [swing]),
      ...(effort === undefined ? [] : [effort]),
    ];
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

  /*
   * Whether the style's arm swing reaches an action; none when it states none.
   */
  function reachArmSwing(
    family: AutoMovieMotionHumanActionKey,
    resolved: object,
    style: IAutoMovieMotionHumanStyle,
  ): IAutoMovieMotionHumanStyle.IReach | undefined {
    if (style.armSwing === undefined) return undefined;
    if (family !== "walk" && family !== "run")
      return { type: "inactive", preference: "armSwing", reason: "unsupported" };
    return (resolved as IGaitParams).armSwing === undefined
      ? { type: "applied", preference: "armSwing" }
      : { type: "inactive", preference: "armSwing", reason: "explicit" };
  }

  /*
   * Whether the style's Effort reaches an action; none when it states no
   * factor.
   */
  function reachEffort(
    family: AutoMovieMotionHumanActionKey,
    resolved: object,
    style: IAutoMovieMotionHumanStyle,
  ): IAutoMovieMotionHumanStyle.IReach | undefined {
    const { weight, space, flow }: IAutoMovieMotionHumanStyle.IEffort =
      style.effort ?? {};
    if (weight === undefined && space === undefined && flow === undefined)
      return undefined;
    if (family !== "gesture")
      return { type: "inactive", preference: "effort", reason: "unsupported" };
    const own: IAutoMovieMotionHumanEffort.IEffort | undefined = (
      resolved as IEffortParams
    ).effort;
    return (weight !== undefined && own?.weight === undefined) ||
      (space !== undefined && own?.space === undefined) ||
      (flow !== undefined && own?.flow === undefined)
      ? { type: "applied", preference: "effort" }
      : { type: "inactive", preference: "effort", reason: "explicit" };
  }

  /*
   * An action's own Effort with the style's factors where it leaves them unset.
   */
  function preferred(
    own: IAutoMovieMotionHumanEffort.IEffort | undefined,
    style: IAutoMovieMotionHumanStyle,
  ): IAutoMovieMotionHumanEffort.IEffort {
    const effort: IAutoMovieMotionHumanEffort.IEffort = { ...own };
    const { weight, space, flow }: IAutoMovieMotionHumanStyle.IEffort =
      style.effort ?? {};
    if (weight !== undefined && effort.weight === undefined)
      effort.weight = weight;
    if (space !== undefined && effort.space === undefined) effort.space = space;
    if (flow !== undefined && effort.flow === undefined) effort.flow = flow;
    return effort;
  }
}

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
